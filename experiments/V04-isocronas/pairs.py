"""Amostra reproduzível: 100 pares entre células H3 res 8 do município e o conjunto de células.

Uso, na raiz: .venv/Scripts/python experiments/V04-isocronas/pairs.py
Os pontos são centroides de hexágonos, não endereços.
"""
import csv
import json
import pathlib
import random

import h3

OUT = pathlib.Path("data/derived/v04/r5")
city = json.loads(pathlib.Path("data/raw/ref/municipio_3550308.geojson").read_text(encoding="utf-8"))
geometry = city["features"][0]["geometry"] if city["type"] == "FeatureCollection" else city["geometry"]
cells = sorted(h3.geo_to_cells(geometry, 8))
# destinos em área com ocorrências registradas aproximam áreas habitadas
used = json.loads(pathlib.Path("experiments/P2-atlas-vivo/public/gen/ocorrencias.geojson").read_text(encoding="utf-8"))
habitadas = sorted(f["properties"]["h3"] for f in used["features"] if any(f["properties"][k] for k in ("furto", "roubo")))
rng = random.Random(20261130)

with open(OUT / "cells.csv", "w", newline="") as handle:
    w = csv.writer(handle)
    w.writerow(["id", "lat", "lon"])
    w.writerows([c, *h3.cell_to_latlng(c)] for c in cells)
with open(OUT / "pairs.csv", "w", newline="") as handle:
    w = csv.writer(handle)
    w.writerow(["n", "from", "from_lat", "from_lon", "to", "to_lat", "to_lon"])
    for n in range(100):
        a, b = rng.sample(habitadas, 2)
        w.writerow([n, a, *h3.cell_to_latlng(a), b, *h3.cell_to_latlng(b)])
print("celulas", len(cells), "habitadas", len(habitadas))
