"""Serviços e áreas verdes do OpenStreetMap por hexágono H3 res 8 (ODbL).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_services.py
"Perto" = no hexágono e nos seis vizinhos (cerca de 1 a 1,3 km do centro), em linha reta.
O OSM é colaborativo: ausência no mapa não prova ausência no local.
"""
import json
import pathlib

import duckdb
import h3

PBF = "data/derived/v04/rmsp.osm.pbf"
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
CLASS = """case
  when tags['shop'] in ('supermarket','greengrocer') or tags['amenity']='marketplace' then 'mercado'
  when tags['amenity']='pharmacy' then 'farmacia'
  when tags['amenity'] in ('hospital','clinic','doctors') then 'saude'
  when tags['amenity'] in ('school','kindergarten') then 'escola'
  when tags['leisure'] in ('park','nature_reserve') then 'parque'
  when tags['leisure']='fitness_centre' then 'academia' end"""
KINDS = ["mercado", "farmacia", "saude", "escola", "parque", "academia"]

con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
box = "lat between -24.02 and -23.34 and lon between -46.85 and -46.35"
rows = con.execute(f"""
with w as (select id, {CLASS} k, coalesce(tags['name'], tags['short_name'], tags['official_name']) nome, unnest(refs) node_id from st_readosm('{PBF}')
           where kind='way' and tags is not null and ({CLASS}) is not null),
n as (select id, lat, lon from st_readosm('{PBF}') where kind='node' and {box})
select {CLASS} k, lat, lon, coalesce(tags['name'], tags['short_name'], tags['official_name']) nome from st_readosm('{PBF}')
  where kind='node' and tags is not null and ({CLASS}) is not null and {box}
union all
select w.k, avg(n.lat), avg(n.lon), any_value(w.nome) from w join n on n.id = w.node_id group by w.id, w.k""").fetchall()

own = {}
total = dict.fromkeys(KINDS, 0)
for kind, lat, lon, _ in rows:
    cell = h3.latlng_to_cell(lat, lon, 8)
    own.setdefault(cell, dict.fromkeys(KINDS, 0))[kind] += 1
    total[kind] += 1

city = json.loads(pathlib.Path("data/raw/ref/municipio_3550308.geojson").read_text(encoding="utf-8"))
geometry = city["features"][0]["geometry"] if city["type"] == "FeatureCollection" else city["geometry"]
result = {}
for cell in h3.geo_to_cells(geometry, 8):
    near = [own.get(c) for c in h3.grid_disk(cell, 1)]
    result[cell] = [sum(v[k] for v in near if v) for k in KINDS]
(OUT / "servicos.json").write_text(json.dumps({"tipos": KINDS, "celulas": result}, separators=(",", ":")), encoding="utf-8")
print("locais", total, "celulas", len(result))

# pontos com nome, somente dentro do município
inside = set(result)
points = [{"type": "Feature", "geometry": {"type": "Point", "coordinates": [round(lon, 6), round(lat, 6)]},
           "properties": {"tipo": kind, "nome": name or ""}}
          for kind, lat, lon, name in rows if h3.latlng_to_cell(lat, lon, 8) in inside]
(OUT / "pois.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": points},
                                             ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("pontos", len(points), "com_nome", sum(bool(f["properties"]["nome"]) for f in points))
