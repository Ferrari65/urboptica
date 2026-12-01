"""Sorteia um endereço com rua e número do OpenStreetMap em cada subprefeitura (referência independente do CNEFE).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/auditoria/amostra.py
Saída: experiments/P2-atlas-vivo/auditoria/amostra.json
"""
import json
import pathlib
import random

import duckdb

PBF = "data/derived/v04/rmsp.osm.pbf"
SUB = "experiments/P2-atlas-vivo/public/gen/subprefeituras.geojson"
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
con.execute(f"create table sub as select nome, geom from st_read('{SUB}')")
linhas = con.execute(f"""
with a as (select tags['addr:street'] rua, tags['addr:housenumber'] num, lat, lon from st_readosm('{PBF}')
  where kind='node' and tags['addr:street'] is not null and regexp_full_match(coalesce(tags['addr:housenumber'],''), '[0-9]{{1,5}}')
  and lat between -24.02 and -23.34 and lon between -46.85 and -46.35)
select s.nome, a.rua, a.num, a.lat, a.lon from a join sub s on st_contains(s.geom, st_point(a.lon, a.lat))""").fetchall()
por = {}
for nome, rua, num, lat, lon in linhas:
    por.setdefault(nome, []).append({"sub": nome, "rua": rua, "numero": int(num), "lat": lat, "lng": lon})
random.seed(20261201)
amostra = [random.choice(v) for _, v in sorted(por.items())]
pathlib.Path("experiments/P2-atlas-vivo/auditoria/amostra.json").write_text(json.dumps(amostra, ensure_ascii=False, indent=1), encoding="utf-8")
print(len(linhas), "endereços OSM com número;", len(amostra), "sorteados, um por subprefeitura")
