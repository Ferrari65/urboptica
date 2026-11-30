"""Matriz pré-calculada de tempos H3 res 8 (R5), em blocos, com progresso e retomada.

Mediana das partidas entre 08:00 e 08:30 de 02/12/2026, até 60 min, caminhada a 1,2 m/s.
Roda no contêiner habitat/r5 com /data = data/derived/v04/r5.
"""
import datetime as dt
import pathlib
import time

import geopandas as gpd
import pandas as pd
import r5py

BLOCK = 64
parts = pathlib.Path("/data/matriz")
parts.mkdir(exist_ok=True)
cells = pd.read_csv("/data/cells.csv")
grid = gpd.GeoDataFrame({"id": cells.id}, geometry=gpd.points_from_xy(cells.lon, cells.lat), crs="EPSG:4326")

t0 = time.perf_counter()
network = r5py.TransportNetwork("/data/osm.pbf", ["/data/gtfs.zip"])
print("rede_s", round(time.perf_counter() - t0, 1), flush=True)

for start in range(0, len(grid), BLOCK):
    target = parts / f"{start:05d}.csv.gz"
    if target.exists():
        continue
    t0 = time.perf_counter()
    m = r5py.TravelTimeMatrix(
        network, origins=grid.iloc[start:start + BLOCK], destinations=grid,
        departure=dt.datetime(2026, 12, 2, 8, 0), departure_time_window=dt.timedelta(minutes=30), percentiles=[50],
        transport_modes=[r5py.TransportMode.TRANSIT, r5py.TransportMode.WALK],
        max_time=dt.timedelta(minutes=60), speed_walking=4.32,
    ).dropna()
    m.assign(travel_time=m.travel_time.astype("uint8")).to_csv(parts.joinpath("bloco.tmp"), index=False, compression="gzip"); parts.joinpath("bloco.tmp").rename(target)
    print("bloco", start, "s", round(time.perf_counter() - t0, 1), "pico", open("/sys/fs/cgroup/memory.peak").read().strip(), flush=True)
print("fim", flush=True)
