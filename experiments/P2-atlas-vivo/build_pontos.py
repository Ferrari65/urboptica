"""Delegacias e postos policiais do OpenStreetMap, e chuva e ar mensais do Open-Meteo.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_pontos.py
Chuva (reanálise ERA5) e PM2,5 (modelo CAMS) são ESTIMATIVAS de modelo, não leitura de estação.
Open-Meteo: dados CC BY 4.0; o serviço gratuito é para uso não comercial. Envia só a coordenada do centro.
"""
import collections
import datetime
import json
import pathlib
import urllib.parse
import urllib.request

import duckdb
import h3

PBF = "data/derived/v04/rmsp.osm.pbf"
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
caixa = "lat between -24.02 and -23.34 and lon between -46.85 and -46.35"

con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
linhas = con.execute(f"""
with n as (select id, lat, lon, tags from st_readosm('{PBF}') where kind='node' and {caixa}),
w as (select id, tags, unnest(refs) node_id from st_readosm('{PBF}') where kind='way' and tags is not null and tags['amenity']='police')
select coalesce(tags['name'], tags['short_name'], tags['official_name']), lat, lon from n where tags['amenity']='police'
union all
select any_value(coalesce(w.tags['name'], w.tags['short_name'], w.tags['official_name'])), avg(n.lat), avg(n.lon) from w join n on n.id = w.node_id group by w.id""").fetchall()
cidade = json.loads(pathlib.Path("data/raw/ref/municipio_3550308.geojson").read_text(encoding="utf-8"))
geometria = cidade["features"][0]["geometry"] if cidade["type"] == "FeatureCollection" else cidade["geometry"]
dentro = set(h3.geo_to_cells(geometria, 8))
policia = [[nome or "Unidade policial sem nome no mapa", round(lon, 5), round(lat, 5)]
           for nome, lat, lon in linhas if h3.latlng_to_cell(lat, lon, 8) in dentro]
(OUT / "policia.json").write_text(json.dumps(policia, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
civis = sum(("delegacia" in n.casefold() or "d.p" in n.casefold() or " dp" in n.casefold()) for n, *_ in policia)
print("unidades policiais:", len(policia), "| com cara de delegacia:", civis)


def pedir(base, **q):
    pedido = urllib.request.Request(f"{base}?{urllib.parse.urlencode(q)}", headers={"User-Agent": "urboptica-estudo-local/0.1"})
    return json.load(urllib.request.urlopen(pedido, timeout=60))


fim = (datetime.date.today() - datetime.timedelta(days=6)).isoformat()
ponto = dict(latitude=-23.55, longitude=-46.63, timezone="America/Sao_Paulo")
chuva = pedir("https://archive-api.open-meteo.com/v1/archive", **ponto, start_date="2020-01-01", end_date=fim, daily="precipitation_sum")["daily"]
ar = pedir("https://air-quality-api.open-meteo.com/v1/air-quality", **ponto, start_date="2024-01-01", end_date=fim, hourly="pm2_5")["hourly"]


def por_mes(datas, valores, juntar):
    grupos = collections.defaultdict(list)
    for d, v in zip(datas, valores):
        if v is not None:
            grupos[d[:7]].append(v)
    return {m: round(juntar(v), 1) for m, v in sorted(grupos.items())}


clima = {"ate": fim, "chuva_mm": por_mes(chuva["time"], chuva["precipitation_sum"], sum),
         "pm25": por_mes(ar["time"], ar["pm2_5"], lambda v: sum(v) / len(v))}
(OUT / "clima.json").write_text(json.dumps(clima, separators=(",", ":")), encoding="utf-8")
print("até", fim, "| meses de chuva:", len(clima["chuva_mm"]), "| meses de PM2,5:", len(clima["pm25"]))
print("chuva 2026:", {m[5:]: v for m, v in clima["chuva_mm"].items() if m.startswith("2026")})
