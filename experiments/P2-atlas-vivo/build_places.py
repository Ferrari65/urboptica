"""Locais para a análise por raio: OpenStreetMap (ODbL) e paradas do GTFS.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_places.py
Saída: public/gen/locais.json  [[tipo, lon, lat, nome, horario?], ...]
UBS é identificada pelo nome no OSM; a lista pode estar incompleta.
"""
import csv
import json
import pathlib

import duckdb
import h3

PBF = "data/derived/v04/rmsp.osm.pbf"
GTFS = "data/derived/gtfs_unzip"
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
CLASS = """case
 when tags['shop'] in ('supermarket','greengrocer') or tags['amenity']='marketplace' then 'mercado'
 when tags['amenity']='pharmacy' then 'farmacia'
 when regexp_matches(coalesce(coalesce(tags['name'], tags['short_name'], tags['official_name']),''), '(^|\\s)(UBS|Unidade Básica de Saúde)(\\s|$)') then 'ubs'
 when tags['amenity']='hospital' then 'hospital'
 when tags['amenity'] in ('clinic','doctors') then 'clinica'
 when tags['amenity'] in ('school','kindergarten') then 'escola'
 when tags['amenity'] in ('university','college') then 'universidade'
 when tags['leisure']='fitness_centre' then 'academia'
 when tags['amenity']='restaurant' then 'restaurante'
 when tags['amenity']='cafe' then 'cafe'
 when tags['amenity']='bank' then 'banco'
 when tags['place']='square' or (tags['leisure']='park' and coalesce(tags['name'], tags['short_name'], tags['official_name']) like 'Praça%') then 'praca'
 when tags['leisure'] in ('park','nature_reserve') then 'parque'
 end"""
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
box = "lat between -24.02 and -23.34 and lon between -46.85 and -46.35"
rows = con.execute(f"""
with w as (select id, {CLASS} k, coalesce(tags['name'], tags['short_name'], tags['official_name']) nome, tags['opening_hours'] h, unnest(refs) node_id
           from st_readosm('{PBF}') where kind='way' and tags is not null and ({CLASS}) is not null),
n as (select id, lat, lon from st_readosm('{PBF}') where kind='node' and {box})
select {CLASS} k, lon, lat, coalesce(tags['name'], tags['short_name'], tags['official_name']), tags['opening_hours'] from st_readosm('{PBF}')
  where kind='node' and tags is not null and ({CLASS}) is not null and {box}
union all
select w.k, avg(n.lon), avg(n.lat), any_value(w.nome), any_value(w.h) from w join n on n.id = w.node_id group by w.id, w.k""").fetchall()

city = json.loads(pathlib.Path("data/raw/ref/municipio_3550308.geojson").read_text(encoding="utf-8"))
geometry = city["features"][0]["geometry"] if city["type"] == "FeatureCollection" else city["geometry"]
dentro = set(h3.geo_to_cells(geometry, 8))
itens = [[k, round(lo, 6), round(la, 6), nome or "", *([horario] if horario else [])]
         for k, lo, la, nome, horario in rows if h3.latlng_to_cell(la, lo, 8) in dentro]

tabela = lambda n: csv.DictReader(open(f"{GTFS}/{n}.txt", encoding="utf-8-sig", newline=""))
tipo_rota = {r["route_id"]: r["route_type"] for r in tabela("routes")}
tipo_viagem = {t["trip_id"]: tipo_rota[t["route_id"]] for t in tabela("trips")}
paradas: dict[str, set] = {}
for st in tabela("stop_times"):
    paradas.setdefault(st["stop_id"], set()).add(tipo_viagem[st["trip_id"]])
for s in tabela("stops"):
    modos = paradas.get(s["stop_id"])
    la, lo = float(s["stop_lat"]), float(s["stop_lon"])
    if modos and h3.latlng_to_cell(la, lo, 8) in dentro:
        itens.append(["onibus" if modos == {"3"} else "metro", round(lo, 6), round(la, 6), s["stop_name"]])
(OUT / "locais.json").write_text(json.dumps(itens, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
contagem: dict[str, int] = {}
for i in itens:
    contagem[i[0]] = contagem.get(i[0], 0) + 1
print(len(itens), contagem, "KB", (OUT / "locais.json").stat().st_size // 1024)
