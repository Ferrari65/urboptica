"""Amostra de 300 endereços do OpenStreetMap, independente do CNEFE, para avaliar a busca.

Uso, na raiz: .venv/Scripts/python experiments/V05-geocodificacao/gold.py
Saída fora do Git. A coordenada do OSM pode estar errada; é referência, não verdade absoluta.
"""
import json
import pathlib
import random
import sys

import duckdb

con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
rows = con.execute("""
with city as (select st_union_agg(geom) g from st_read('data/raw/ref/municipio_3550308.geojson')),
n as (select tags['addr:street'] rua, tags['addr:housenumber'] num, lat, lon
      from st_readosm('data/derived/v04/rmsp.osm.pbf')
      where kind='node' and tags['addr:street'] is not null and tags['addr:housenumber'] is not null
        and lat between -24.02 and -23.35 and lon between -46.83 and -46.36)
select rua, num, lat, lon from n, city where regexp_full_match(num, '\\d{1,5}') and st_contains(city.g, st_point(lon, lat))
order by rua, num, lat, lon""").fetchall()
sample = random.Random(int(sys.argv[1]) if len(sys.argv) > 1 else 20261130).sample(rows, 300)
pathlib.Path("data/derived/cnefe/gold.json").write_text(
    json.dumps([{"consulta": f"{r}, {n}", "lat": a, "lon": o} for r, n, a, o in sample], ensure_ascii=False), encoding="utf-8")
print("candidatos", len(rows), "amostra", len(sample))
