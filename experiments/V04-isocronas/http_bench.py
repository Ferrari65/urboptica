"""Tempo porta a porta em MOTIS e OTP: mediana de 6 partidas entre 08:00 e 08:50 (02/12/2026).

Uso: python http_bench.py motis|otp
Inclui a espera até a partida. Caminhada a 1,2 m/s. Sem alcance em 120 min = vazio.
"""
import csv
import datetime as dt
import json
import statistics
import sys
import time
import urllib.parse
import urllib.request

TIMEOUT = 20
START = dt.datetime.fromisoformat("2026-12-02T08:00:00-03:00")
WALK = 1.2


def get(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as res:
        return json.load(res)


def minutes(end: str, start: dt.datetime) -> float:
    return (dt.datetime.fromisoformat(end.replace("Z", "+00:00")) - start).total_seconds() / 60


def motis(p, when):
    query = urllib.parse.urlencode({
        "fromPlace": f"{p['from_lat']},{p['from_lon']}", "toPlace": f"{p['to_lat']},{p['to_lon']}",
        "time": when.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "pedestrianSpeed": WALK, "maxPreTransitTime": 1800, "maxPostTransitTime": 1800, "maxDirectTime": 7200,
    })
    data = get(f"http://127.0.0.1:8180/api/v1/plan?{query}")
    options = [minutes(i["endTime"], when) for i in data.get("itineraries", [])]
    options += [i["duration"] / 60 for i in data.get("direct", [])]
    return min(options, default=None)


QUERY = """query($o:PlanLabeledLocationInput!,$d:PlanLabeledLocationInput!,$t:PlanDateTimeInput!){
 planConnection(origin:$o,destination:$d,dateTime:$t,first:5,
   preferences:{street:{walk:{speed:%s}}}){edges{node{end}}}}""" % WALK


def otp(p, when):
    place = lambda k: {"location": {"coordinate": {"latitude": float(p[f"{k}_lat"]), "longitude": float(p[f"{k}_lon"])}}}
    data = get("http://127.0.0.1:8181/otp/gtfs/v1", {"query": QUERY, "variables": {
        "o": place("from"), "d": place("to"), "t": {"earliestDeparture": when.isoformat()}}})
    if data.get("errors"):
        raise RuntimeError(data["errors"][0]["message"])
    return min((minutes(e["node"]["end"], when) for e in data["data"]["planConnection"]["edges"]), default=None)


def main(engine):
    fn = {"motis": motis, "otp": otp}[engine]
    pairs = list(csv.DictReader(open("data/derived/v04/r5/pairs.csv")))
    for p in pairs[:5]:  # aquecimento, fora da medição
        try:
            fn(p, START)
        except (TimeoutError, RuntimeError):
            pass
    latency, rows, falhas = [], [], 0
    for p in pairs:
        values = []
        for step in range(6):
            t0 = time.perf_counter()
            try:
                value = fn(p, START + dt.timedelta(minutes=10 * step))
            except (TimeoutError, RuntimeError):
                value, falhas = None, falhas + 1
            latency.append((time.perf_counter() - t0) * 1000)
            values.append(value)
        found = [v for v in values if v is not None and v <= 120]
        rows.append([p["n"], round(statistics.median(found), 1) if len(found) >= 4 else ""])
    with open(f"data/derived/v04/times_{engine}.csv", "w", newline="") as handle:
        w = csv.writer(handle)
        w.writerow(["n", "min"])
        w.writerows(rows)
    latency.sort()
    print(engine, "requisicoes", len(latency), "p50_ms", round(latency[len(latency) // 2]),
          "p95_ms", round(latency[int(len(latency) * .95)]), "sem_rota", sum(r[1] == "" for r in rows), "falhas", falhas, flush=True)


main(sys.argv[1])
