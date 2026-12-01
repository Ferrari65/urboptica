"""Primeira e última partida programada numa estação, a partir do GTFS (frequencies + stop_times).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/auditoria/gtfs_estacao.py "Jardim São Paulo"
A janela de frequencies vale para a PARTIDA no terminal; na estação soma-se o deslocamento da parada.
Viagens com exact_times=0 partem a cada headway desde start_time até antes de end_time.
"""
import csv
import pathlib
import sys

G = pathlib.Path("data/derived/gtfs_unzip")


def tabela(nome):
    with (G / f"{nome}.txt").open(encoding="utf-8-sig") as f:
        yield from csv.DictReader(f)


def seg(h):
    a, b, c = (int(x) for x in h.split(":"))
    return a * 3600 + b * 60 + c


def hora(s):
    return f"{s // 3600:02d}:{s % 3600 // 60:02d}"


alvo = sys.argv[1].casefold()
paradas = {s["stop_id"]: s["stop_name"] for s in tabela("stops") if alvo in s["stop_name"].casefold()}
rotas = {r["route_id"]: r for r in tabela("routes") if r["route_type"] in ("1", "2")}
viagens = {t["trip_id"]: t for t in tabela("trips") if t["route_id"] in rotas}
servicos = {c["service_id"]: c for c in tabela("calendar")}
desloc, primeira_parada = {}, {}
for st in tabela("stop_times"):
    if st["trip_id"] not in viagens:
        continue
    t = seg(st["departure_time"])
    primeira_parada.setdefault(st["trip_id"], t)
    if st["stop_id"] in paradas:
        desloc[st["trip_id"]] = t - primeira_parada[st["trip_id"]]
janelas = {}
for f in tabela("frequencies"):
    if f["trip_id"] in desloc:
        janelas.setdefault(f["trip_id"], []).append((seg(f["start_time"]), seg(f["end_time"]), int(f["headway_secs"])))
print("paradas:", paradas)
for trip, js in sorted(janelas.items()):
    v = viagens[trip]
    d = desloc[trip]
    partidas = sorted({s + k * h for s, e, h in js for k in range(0, (e - s) // h + 1) if s + k * h < e})
    c = servicos[v["service_id"]]
    dias = "".join(x[0] for x in ("seg", "ter", "qua", "qui", "sex", "sab", "dom") if c[{"seg": "monday", "ter": "tuesday", "qua": "wednesday", "qui": "thursday", "sex": "friday", "sab": "saturday", "dom": "sunday"}[x]] == "1")
    print(f'{v["route_id"]} sentido {v["trip_headsign"]:<12} serviço {v["service_id"]} ({dias}) janela {hora(min(s for s, _, _ in js))}-{hora(max(e for _, e, _ in js))} '
          f'| na estação: primeira {hora(partidas[0] + d)} última {hora(partidas[-1] + d)} | deslocamento {d // 60} min | intervalos {sorted({h // 60 for _, _, h in js})}')
