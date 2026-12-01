"""Intervalo programado por linha e hora do dia, a partir do GTFS da SPTrans (frequencies.txt).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_mobilidade.py
É a GRADE PROGRAMADA de um dia útil, não o que aconteceu: não mede atraso nem lotação.
"""
import collections
import csv
import json
import pathlib

GTFS = pathlib.Path("data/derived/gtfs_unzip")
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")


def tabela(nome):
    with (GTFS / f"{nome}.txt").open(encoding="utf-8-sig") as f:
        yield from csv.DictReader(f)


rotas = {r["route_id"]: r for r in tabela("routes")}
viagens = {t["trip_id"]: t for t in tabela("trips")}
servicos_uteis = {c["service_id"] for c in tabela("calendar") if c["monday"] == "1"}

trilho = collections.defaultdict(lambda: [None] * 24)  # menor intervalo programado em cada hora
onibus_hora = [0] * 24  # partidas de ônibus programadas por hora, cidade inteira
linhas_onibus = set()
for f in tabela("frequencies"):
    v = viagens.get(f["trip_id"])
    if not v or v["service_id"] not in servicos_uteis:
        continue
    rota = rotas[v["route_id"]]
    intervalo = int(f["headway_secs"]) / 60
    h0, m0 = (int(x) for x in f["start_time"].split(":")[:2])
    h1, m1 = (int(x) for x in f["end_time"].split(":")[:2])
    for minuto in range(h0 * 60 + m0, h1 * 60 + m1):
        h = (minuto // 60) % 24
        if rota["route_type"] in ("1", "2"):
            atual = trilho[v["route_id"]][h]
            trilho[v["route_id"]][h] = intervalo if atual is None else min(atual, intervalo)
        elif rota["route_type"] == "3":
            onibus_hora[h] += 1 / intervalo
            linhas_onibus.add(v["route_id"])

saida = {
    "fonte": "GTFS SPTrans de 29/11/2026, dia útil programado",
    "trilho": {r: {"cor": "#" + rotas[r]["route_color"], "intervalo": [None if x is None else round(x, 1) for x in hs]}
               for r, hs in sorted(trilho.items())},
    "onibus": {"partidas_por_hora": [round(x) for x in onibus_hora], "linhas": len(linhas_onibus)},
}
(OUT / "mobilidade.json").write_text(json.dumps(saida, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("linhas de trilho:", len(trilho), "| linhas de ônibus:", len(linhas_onibus))
print("ônibus às 7h e às 3h:", saida["onibus"]["partidas_por_hora"][7], saida["onibus"]["partidas_por_hora"][3])
print({r: v["intervalo"][7] for r, v in saida["trilho"].items()})
