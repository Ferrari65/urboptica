"""Amostra estratificada de endereços com número no OpenStreetMap, para calibrar a geocodificação.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/auditoria/amostra300.py
Estratos: 10 por subprefeitura (32 x 10), mais 40 a até 400 m de estação e 40 a até 100 m de borda de inundação.
Endereços do OSM marcados com fonte do IBGE ou da prefeitura ficam de fora, para não comparar o CNEFE com ele mesmo.
"""
import json
import pathlib
import random

import duckdb

PBF = "data/derived/v04/rmsp.osm.pbf"
A = pathlib.Path("experiments/P2-atlas-vivo/auditoria")
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
con.execute("create table sub as select nome, geom from st_read('experiments/P2-atlas-vivo/public/gen/subprefeituras.geojson')")
con.execute("create table inund as select st_boundary(geom) b from st_read('data/raw/ambiente/sgb_inundacao.geojson') where municipio ilike '%paulo%'")
est = json.loads(pathlib.Path("experiments/P2-atlas-vivo/public/gen/estacoes.geojson").read_text(encoding="utf-8"))["features"]
con.execute("create table est (x double, y double)")
con.executemany("insert into est values (?, ?)", [f["geometry"]["coordinates"] for f in est])
con.execute(f"""create table a as select tags['addr:street'] rua, tags['addr:housenumber'] num, lat, lon,
  coalesce(tags['source'], tags['addr:source'], '') fonte from st_readosm('{PBF}')
  where kind='node' and tags['addr:street'] is not null and regexp_full_match(coalesce(tags['addr:housenumber'],''), '[0-9]{{1,5}}')
  and lat between -24.02 and -23.34 and lon between -46.85 and -46.35""")
fontes = con.execute("select fonte, count(*) from a group by 1 order by 2 desc limit 8").fetchall()
con.execute("create table b as select a.*, s.nome sub from a join sub s on st_contains(s.geom, st_point(a.lon, a.lat)) where not regexp_matches(lower(fonte), 'ibge|cnefe|prefeitura|geosampa')")
linhas = con.execute("select sub, rua, num, lat, lon from b").fetchall()
perto_est = con.execute("""select distinct b.sub, b.rua, b.num, b.lat, b.lon from b, est
  where abs(b.lat - est.y) < 0.004 and abs(b.lon - est.x) < 0.004""").fetchall()
perto_inund = con.execute("""select b.sub, b.rua, b.num, b.lat, b.lon from (select * from b using sample 30000 (reservoir, 7)) b, inund
  where st_dwithin(inund.b, st_point(b.lon, b.lat), 0.0009)""").fetchall()

random.seed(20261201)
por = {}
for r in linhas:
    por.setdefault(r[0], []).append(r)
amostra, vistos = [], set()


def pega(r, estrato):
    chave = (r[1], r[2])
    if chave in vistos:
        return
    vistos.add(chave)
    amostra.append({"sub": r[0], "rua": r[1], "numero": int(r[2]), "lat": r[3], "lng": r[4], "estrato": estrato})


for _, v in sorted(por.items()):
    for r in random.sample(v, min(10, len(v))):
        pega(r, "subprefeitura")
for r in random.sample(perto_est, min(40, len(perto_est))):
    pega(r, "perto de estação")
for r in random.sample(perto_inund, min(40, len(perto_inund))):
    pega(r, "borda de inundação")
(A / "amostra300.json").write_text(json.dumps(amostra, ensure_ascii=False), encoding="utf-8")
print("fontes declaradas no OSM:", fontes)
print(len(linhas), "endereços OSM elegíveis;", len(amostra), "sorteados", {e: sum(x["estrato"] == e for x in amostra) for e in ("subprefeitura", "perto de estação", "borda de inundação")})
