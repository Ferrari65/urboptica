"""R5: rede, os mesmos 100 pares, uma isócrona e a matriz pré-calculada H3 res 8.

Roda no contêiner habitat/r5 com /data = data/derived/v04/r5 (osm.pbf e gtfs.zip dentro).
"""
import csv
import datetime as dt
import time

import geopandas as gpd
import pandas as pd
import r5py

WHEN = dt.datetime(2026, 12, 2, 8, 0)
COMMON = dict(departure=WHEN, departure_time_window=dt.timedelta(hours=1), percentiles=[50],
              transport_modes=[r5py.TransportMode.TRANSIT, r5py.TransportMode.WALK],
              max_time=dt.timedelta(minutes=120), speed_walking=4.32)


def points(frame, key, lat, lon):
    return gpd.GeoDataFrame({"id": frame[key]}, geometry=gpd.points_from_xy(frame[lon], frame[lat]), crs="EPSG:4326")


t0 = time.perf_counter()
network = r5py.TransportNetwork("/data/osm.pbf", ["/data/gtfs.zip"])
print("rede_s", round(time.perf_counter() - t0, 1))

pairs = pd.read_csv("/data/pairs.csv")
latency, rows = [], []
for p in pairs.to_dict("records"):
    one = pd.DataFrame([p])
    t0 = time.perf_counter()
    m = r5py.TravelTimeMatrix(network, origins=points(one, "from", "from_lat", "from_lon"),
                              destinations=points(one, "to", "to_lat", "to_lon"), **COMMON)
    latency.append((time.perf_counter() - t0) * 1000)
    value = m.travel_time.iloc[0]
    rows.append([p["n"], "" if pd.isna(value) else float(value)])
with open("/data/times_r5.csv", "w", newline="") as handle:
    w = csv.writer(handle)
    w.writerow(["n", "min"])
    w.writerows(rows)
latency.sort()
print("par_p50_ms", round(latency[50]), "par_p95_ms", round(latency[95]), "sem_rota", sum(r[1] == "" for r in rows))

cells = pd.read_csv("/data/cells.csv")
grid = points(cells, "id", "lat", "lon")
latency = []
for i in range(0, len(grid), len(grid) // 30):
    t0 = time.perf_counter()
    r5py.TravelTimeMatrix(network, origins=grid.iloc[[i]], destinations=grid, **COMMON)
    latency.append((time.perf_counter() - t0) * 1000)
latency.sort()
print("um_para_todos_celulas", len(grid), "p50_ms", round(latency[len(latency) // 2]),
      "p95_ms", round(latency[int(len(latency) * .95)]))

t0 = time.perf_counter()
matrix = r5py.TravelTimeMatrix(network, origins=grid, destinations=grid, **COMMON)
print("matriz_completa_s", round(time.perf_counter() - t0), "linhas", len(matrix))
matrix = matrix.dropna()
matrix["travel_time"] = matrix.travel_time.astype("uint8")
matrix.to_parquet("/data/matriz_res8_0800.parquet", compression="zstd", index=False)
print("alcancaveis", len(matrix))
print("pico_bytes", open("/sys/fs/cgroup/memory.peak").read().strip())
