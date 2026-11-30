"""Converte os blocos da matriz do R5 em um binário N x N para o navegador.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/export_times.py
Byte [origem * N + destino] = minutos; 255 = sem alcance em 60 min.
Só publica a matriz completa, para a tela nunca ordenar lugares com dados pela metade.
"""
import csv
import json
import pathlib
import sys

import duckdb

SRC = pathlib.Path("data/derived/v04/r5")
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
ids = [r["id"] for r in csv.DictReader(open(SRC / "cells.csv"))]
n = len(ids)
blocks = sorted((SRC / "matriz").glob("*.csv.gz"))
expected = (n + 63) // 64
if len(blocks) < expected:
    sys.exit(f"matriz incompleta: {len(blocks)} de {expected} blocos")
index = {c: i for i, c in enumerate(ids)}
data = bytearray(b"\xff") * (n * n)
con = duckdb.connect()
for origin, target, minutes in con.execute(
        f"select from_id, to_id, travel_time from read_csv('{(SRC / "matriz").as_posix()}/*.csv.gz')").fetchall():
    data[index[origin] * n + index[target]] = minutes
(OUT / "tempos.bin").write_bytes(data)
(OUT / "tempos.json").write_text(json.dumps({"celulas": ids}), encoding="utf-8")
print("celulas", n, "bytes", len(data))
