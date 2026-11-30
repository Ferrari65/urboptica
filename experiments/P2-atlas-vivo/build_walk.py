"""Rede de caminhada do OpenStreetMap em blocos e distâncias a pé por hexágono.

Uso, na raiz (depois de build_services.py):
  .venv/Scripts/python experiments/P2-atlas-vivo/build_walk.py
Saída: public/gen/ruas/<x>_<y>.json (linhas [lon,lat,lon,lat...] em graus*1e5, grade de 0,01 grau)
       public/gen/caminhada.json  {tipos, celulas: {h3: [[metros_ate_o_mais_proximo | null, quantos_ate_1200m], ...]}}
Sem inclinação, semáforos ou calçadas ruins: é distância pela rede, não conforto.
"""
import heapq
import json
import math
import pathlib
import shutil
import time

import duckdb
import h3

PBF = "data/derived/v04/rmsp.osm.pbf"
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
LIMITE = 2500  # metros
t0 = time.perf_counter()
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
box = (-46.86, -24.03, -46.34, -23.34)
con.execute(f"""create table n as select id, round(lon*1e5)::int x, round(lat*1e5)::int y from st_readosm('{PBF}')
  where kind='node' and lon between {box[0]} and {box[2]} and lat between {box[1]} and {box[3]}""")
con.execute(f"""create table w as select id way, unnest(refs) node, unnest(range(len(refs))) seq from st_readosm('{PBF}')
  where kind='way' and tags['highway'] is not null
    and tags['highway'] not in ('motorway','motorway_link','construction','proposed','raceway')
    and coalesce(tags['foot'],'') <> 'no' and coalesce(tags['access'],'') not in ('private','no')""")

lines: dict[int, list] = {}
for way, x, y in con.execute("select way, x, y from w join n on n.id = w.node order by way, seq").fetchall():
    lines.setdefault(way, []).append((x, y))


def dist(a, b):
    return math.hypot((b[1] - a[1]) * 1.1132, (b[0] - a[0]) * 1.1132 * math.cos(math.radians(a[1] / 1e5)))


graph: dict[tuple, list] = {}
tiles: dict[tuple, list] = {}
for pts in lines.values():
    for a, b in zip(pts, pts[1:]):
        if a == b:
            continue
        d = dist(a, b)
        graph.setdefault(a, []).append((b, d))
        graph.setdefault(b, []).append((a, d))
    # a linha vai para todo bloco que toca; o navegador junta pelos pontos iguais
    for key in {(x // 1000, y // 1000) for x, y in pts}:
        tiles.setdefault(key, []).append([v for p in pts for v in p])

folder = OUT / "ruas"
if folder.exists():
    shutil.rmtree(folder)
folder.mkdir(parents=True)
for (x, y), value in tiles.items():
    (folder / f"{x}_{y}.json").write_text(json.dumps(value, separators=(",", ":")), encoding="utf-8")
print("vias", len(lines), "nos", len(graph), "blocos", len(tiles), "s", round(time.perf_counter() - t0), flush=True)

# maior componente conexo: evita prender a origem num trecho isolado
comp: dict[tuple, int] = {}
sizes = []
for start in graph:
    if start in comp:
        continue
    stack, count = [start], 0
    comp[start] = len(sizes)
    while stack:
        node = stack.pop()
        count += 1
        for nxt, _ in graph[node]:
            if nxt not in comp:
                comp[nxt] = len(sizes)
                stack.append(nxt)
    sizes.append(count)
main = max(range(len(sizes)), key=sizes.__getitem__)

bins: dict[tuple, list] = {}
for node, c in comp.items():
    if c == main:
        bins.setdefault((node[0] // 500, node[1] // 500), []).append(node)


def snap(x, y):
    """nó da rede principal mais próximo, até cerca de 500 m"""
    near = [n for i in (-1, 0, 1) for j in (-1, 0, 1) for n in bins.get((x // 500 + i, y // 500 + j), [])]
    return min(near, key=lambda n: dist((x, y), n), default=None)


pois = json.loads((OUT / "pois.geojson").read_text(encoding="utf-8"))["features"]
kinds = ["mercado", "farmacia", "saude", "escola", "parque", "academia"]
at: dict[tuple, list] = {}
for i, f in enumerate(pois):
    lon, lat = f["geometry"]["coordinates"]
    node = snap(round(lon * 1e5), round(lat * 1e5))
    if node:
        at.setdefault(node, []).append((kinds.index(f["properties"]["tipo"]), i))
stations = json.loads((OUT / "estacoes.geojson").read_text(encoding="utf-8"))["features"]
for i, f in enumerate(stations):
    lon, lat = f["geometry"]["coordinates"]
    node = snap(round(lon * 1e5), round(lat * 1e5))
    if node:
        at.setdefault(node, []).append((len(kinds), -i - 1))

cells = json.loads((OUT / "servicos.json").read_text(encoding="utf-8"))["celulas"]
result = {}
for cell in cells:
    lat, lon = h3.cell_to_latlng(cell)
    origin = snap(round(lon * 1e5), round(lat * 1e5))
    if origin is None:
        continue
    near = [None] * (len(kinds) + 1)
    count = [0] * (len(kinds) + 1)
    seen: set = set()
    best = {origin: 0.0}
    queue = [(0.0, origin)]
    while queue:
        d, node = heapq.heappop(queue)
        if d > best[node]:
            continue
        for kind, ident in at.get(node, ()):
            if ident not in seen:
                seen.add(ident)
                near[kind] = round(d) if near[kind] is None else near[kind]
                count[kind] += d <= 1200
        for nxt, w in graph[node]:
            nd = d + w
            if nd <= LIMITE and nd < best.get(nxt, 1e9):
                best[nxt] = nd
                heapq.heappush(queue, (nd, nxt))
    result[cell] = [[near[k], count[k]] for k in range(len(kinds) + 1)]

(OUT / "caminhada.json").write_text(json.dumps({"tipos": kinds + ["trilho"], "celulas": result}, separators=(",", ":")), encoding="utf-8")
print("celulas", len(result), "s", round(time.perf_counter() - t0))
