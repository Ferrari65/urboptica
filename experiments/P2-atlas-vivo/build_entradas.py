"""Entradas de estações de metrô e trem do OpenStreetMap (railway=subway_entrance, train_station_entrance).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_entradas.py
Cada entrada é ligada à estação do GTFS mais próxima, até 400 m. Estações sem entrada mapeada seguem
usando o ponto da parada, com aviso.
"""
import json
import math
import pathlib

import duckdb

PBF = "data/derived/v04/rmsp.osm.pbf"
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
linhas = con.execute(f"""select coalesce(tags['name'], tags['ref'], ''), tags['wheelchair'], lat, lon, tags['railway']
  from st_readosm('{PBF}') where kind='node' and tags['railway'] in ('subway_entrance', 'train_station_entrance')
  and lat between -24.02 and -23.34 and lon between -46.85 and -46.35""").fetchall()
est = json.loads((OUT / "estacoes.geojson").read_text(encoding="utf-8"))["features"]


def metros(a, b):
    return math.hypot((a[0] - b[0]) * 102_000, (a[1] - b[1]) * 111_000)


por_estacao = {}
for nome, cadeira, lat, lon, tipo in linhas:
    p = [round(lon, 6), round(lat, 6)]
    perto = min(est, key=lambda f: metros(f["geometry"]["coordinates"], p))
    if metros(perto["geometry"]["coordinates"], p) <= 400:
        por_estacao.setdefault(perto["properties"]["nome"], []).append({"ponto": p, "nome": nome, "acessivel": cadeira == "yes"})
nomes = {f["properties"]["nome"] for f in est}
(OUT / "entradas.json").write_text(json.dumps(por_estacao, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("entradas no OSM:", len(linhas), "| ligadas a estações:", sum(len(v) for v in por_estacao.values()),
      "| estações com entrada:", len(por_estacao), "de", len(nomes),
      "| marcadas acessíveis:", sum(e["acessivel"] for v in por_estacao.values() for e in v))
print("exemplo:", por_estacao.get("Jardim São Paulo-ayrton Senna"))
