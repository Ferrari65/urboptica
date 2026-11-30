"""Gera os GeoJSON do protótipo a partir de dados reais locais (uso interno).

Uso, na raiz do projeto: .venv/Scripts/python experiments/P2-atlas-vivo/build_data.py
Contagens abaixo de 5 viram null no arquivo, não só na tela.
"""
import csv
import json
import pathlib

import duckdb
import h3

OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
GTFS = "data/derived/gtfs_unzip"
FAMILIES = {
    "furto": "FURTO - OUTROS",
    "roubo": "ROUBO - OUTROS",
    "furto_veiculo": "FURTO DE VEÍCULO",
    "lesao": "LESÃO CORPORAL DOLOSA",
}
OUT.mkdir(parents=True, exist_ok=True)
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")


def write(name, data):
    (OUT / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(name, (OUT / name).stat().st_size)


def feature(geometry, **props):
    return {"type": "Feature", "geometry": geometry, "properties": props}


def collection(features):
    return {"type": "FeatureCollection", "features": features}


# Ocorrências: 12 meses mais recentes, H3 resolução 8
con.execute("create table c as select * from read_csv('data/derived/ssp_capital.csv', all_varchar=true)")
con.execute("create table city as select st_union_agg(geom) g from st_read('data/raw/ref/municipio_3550308.geojson')")
con.execute("""create table r as select NATUREZA_APURADA nat,
  ANO_ESTATISTICA::int*12 + MES_ESTATISTICA::int ym,
  try_cast(replace(LATITUDE, ',', '.') as double) lat, try_cast(replace(LONGITUDE, ',', '.') as double) lon from c""")
con.execute("""create table p as select lat, lon from
  (select distinct lat, lon from r where lat between -90 and -1 and lon between -180 and -1)
  where st_contains((select g from city), st_point(lon, lat))""")
# os 500 pontos mais repetidos (mesmo critério do V02), marcados como baixa precisão
con.execute("""create table top as select lat, lon from r join p using (lat, lon)
  group by lat, lon order by count(*) desc, lat, lon limit 500""")
last = con.execute("select max(ym) from r").fetchone()[0]
names = {v: k for k, v in FAMILIES.items()}
marks = ",".join(f"'{v}'" for v in FAMILIES.values())
rows = con.execute(f"""select r.nat, r.lat, r.lon, (t.lat is not null)
  from r join p using (lat, lon) left join top t on t.lat=r.lat and t.lon=r.lon
  where r.nat in ({marks}) and r.ym > {last - 12}""").fetchall()
cells = {}
for nat, lat, lon, stacked in rows:
    cell = cells.setdefault(h3.latlng_to_cell(lat, lon, 8), {"n": dict.fromkeys(FAMILIES, 0), "s": 0})
    cell["n"][names[nat]] += 1
    cell["s"] += bool(stacked)

features = []
for key, value in cells.items():
    ring = [[round(lon, 6), round(lat, 6)] for lat, lon in h3.cell_to_boundary(key)]
    total = sum(value["n"].values())
    counts = {k: (v if v >= 5 else None) for k, v in value["n"].items()}
    features.append(feature({"type": "Polygon", "coordinates": [ring + ring[:1]]}, h3=key,
                            baixa_precisao=total >= 5 and value["s"] / total >= 0.5, **counts))
write("ocorrencias.geojson", collection(features))

# Quebras por quintil de cada tipo, sobre as células publicáveis
breaks = {}
for family in FAMILIES:
    values = sorted(f["properties"][family] for f in features if f["properties"][family])
    cuts = [values[int(len(values) * q)] for q in (0.2, 0.4, 0.6, 0.8)]
    breaks[family] = sorted(set(c for c in cuts if c > 5))

# Limite municipal
write("municipio.geojson", json.loads(pathlib.Path("data/raw/ref/municipio_3550308.geojson").read_text(encoding="utf-8")))


def table(name):
    with open(f"{GTFS}/{name}.txt", encoding="utf-8-sig", newline="") as handle:
        yield from csv.DictReader(handle)


routes = {r["route_id"]: r for r in table("routes") if r["route_type"] in ("1", "2")}
trips = {t["trip_id"]: t for t in table("trips") if t["route_id"] in routes}
shapes = {t["shape_id"]: t["route_id"] for t in trips.values()}
points = {}
for row in table("shapes"):
    if row["shape_id"] in shapes:
        points.setdefault(row["shape_id"], []).append(
            (int(row["shape_pt_sequence"]), [round(float(row["shape_pt_lon"]), 6), round(float(row["shape_pt_lat"]), 6)]))
write("linhas.geojson", collection([
    feature({"type": "LineString", "coordinates": [p for _, p in sorted(pts)]},
            linha=shapes[sid], cor="#" + routes[shapes[sid]]["route_color"])
    for sid, pts in points.items()]))

headway = {}
for row in table("frequencies"):
    if row["trip_id"] in trips:
        route = trips[row["trip_id"]]["route_id"]
        minutes = int(row["headway_secs"]) // 60
        low, high, start, end = headway.get(route, (minutes, minutes, row["start_time"], row["end_time"]))
        headway[route] = (min(low, minutes), max(high, minutes), min(start, row["start_time"]), max(end, row["end_time"]))
served = {}
for row in table("stop_times"):
    if row["trip_id"] in trips:
        served.setdefault(row["stop_id"], set()).add(trips[row["trip_id"]]["route_id"])
write("estacoes.geojson", collection([
    feature({"type": "Point", "coordinates": [float(s["stop_lon"]), float(s["stop_lat"])]},
            nome=s["stop_name"],
            linhas=json.dumps([{"id": r, "cor": "#" + routes[r]["route_color"], "min": headway[r][0],
                                "max": headway[r][1], "de": headway[r][2][:5], "ate": headway[r][3][:5]}
                               for r in sorted(served[s["stop_id"]])], ensure_ascii=False))
    for s in table("stops") if s["stop_id"] in served]))

# Série mensal da cidade: todos os registros, com ou sem coordenada (ADR-008)
serie = {}
for family, nat in FAMILIES.items():
    serie[family] = [[(ym - 1) // 12, (ym - 1) % 12 + 1, n] for ym, n in con.execute(
        "select ym, count(*) from r where nat = ? group by 1 order by 1", [nat]).fetchall()]

write("meta.json", {"serie": serie, "inicio": [(last - 12) // 12, (last - 12) % 12 + 1], "fim": [(last - 1) // 12, (last - 1) % 12 + 1],
                    "quebras": breaks, "gtfs": "29/11/2026"})
