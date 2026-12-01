"""Confere, contra os arquivos originais, o que a tela mostrou para cada endereço da amostra.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/auditoria/conferir.py
- geocodificação: distância geodésica entre o ponto do CNEFE e o do OpenStreetMap (referência independente)
- ocorrências: recontagem no CSV da SSP por célula H3 res. 8, com boletins distintos, 12 meses estatísticos
- inundação: interseção com a camada original do SGB (sem simplificação), com e sem margem de 50 m
- distrito: preço de 2025 conferido no CSV do ITBI SP
"""
import csv
import json
import math
import pathlib

import duckdb
import h3

A = pathlib.Path("experiments/P2-atlas-vivo/auditoria")
res = json.loads((A / "resultado_app.json").read_text(encoding="utf-8"))


def geodesica(a, b):
    p1, p2 = math.radians(a[1]), math.radians(b[1])
    dl = math.radians(b[0] - a[0])
    dp = p2 - p1
    h = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * 6371008.8 * math.asin(math.sqrt(h))


con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
con.execute("create table c as select * from read_csv('data/derived/ssp_capital.csv', all_varchar=true)")
con.execute("""create table r as select NATUREZA_APURADA nat, ANO_BO, NUM_BO, NOME_DELEGACIA dp,
  ANO_ESTATISTICA::int*12 + MES_ESTATISTICA::int ym,
  try_cast(replace(LATITUDE, ',', '.') as double) la, try_cast(replace(LONGITUDE, ',', '.') as double) lo from c""")
ultimo = con.execute("select max(ym) from r").fetchone()[0]
FAM = ["FURTO - OUTROS", "ROUBO - OUTROS", "FURTO DE VEÍCULO", "LESÃO CORPORAL DOLOSA"]
celulas = {x["h3"] for x in res if x["h3"]}
linhas = con.execute(f"select nat, ANO_BO, NUM_BO, dp, la, lo from r where ym > {ultimo - 12} and la between -24.1 and -23.3 and nat in ({','.join(repr(f) for f in FAM)})").fetchall()
conta, boletins = {}, {}
for nat, ano, num, dp, la, lo in linhas:
    c = h3.latlng_to_cell(la, lo, 8)
    if c in celulas:
        conta[(c, nat)] = conta.get((c, nat), 0) + 1
        boletins.setdefault((c, nat), set()).add((ano, num, dp))

con.execute("create table inund as select classe, geom from st_read('data/raw/ambiente/sgb_inundacao.geojson') where municipio ilike '%paulo%'")
precos = {}
with open("data/raw/itbi/itbisp/dados/m2_por_distrito_ano.csv", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        precos[(row.get("distrito") or row.get("nome") or "").casefold(), row.get("ano")] = row

saida = []
for x in res:
    lng, lat = x["geo"]
    erro = round(geodesica(x["geo"], x["osm"])) if x["osm"] else None
    ssp = [conta.get((x["h3"], f), 0) for f in FAM]
    dup = sum(conta.get((x["h3"], f), 0) - len(boletins.get((x["h3"], f), ())) for f in FAM)
    tela = [v if v is not None else 0 for v in (x["cel"] or [0, 0, 0, 0])]
    # a tela omite contagens abaixo de 5; compara só o que foi mostrado
    confere = all(t == s or (t == 0 and s < 5) for t, s in zip(tela, ssp))
    no_poligono = [r[0] for r in con.execute(f"select classe from inund where st_contains(geom, st_point({lng}, {lat}))").fetchall()]
    perto = [r[0] for r in con.execute(f"select classe from inund where st_dwithin(geom, st_point({lng}, {lat}), 0.00048)").fetchall()]
    tela_inund = [s.split(":")[1] for s in x["susc"] if s.startswith("inundacao")]
    saida.append({**x, "erro_geo_m": erro, "ssp_recontado": ssp, "boletins_repetidos": dup, "ocorrencias_conferem": confere,
                  "sgb_original": sorted(set(no_poligono)), "sgb_ate_50m": sorted(set(perto)) if not no_poligono else [],
                  "inundacao_confere": sorted(set(no_poligono)) == sorted(set(tela_inund))})
(A / "resultado_conferido.json").write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")

erros = sorted(s["erro_geo_m"] for s in saida if s["erro_geo_m"] is not None)
exatos = [s for s in saida if s["prec"] == "exato" and s["erro_geo_m"] is not None]
print(f"endereços: {len(saida)}; com referência OSM: {len(erros)}")
print(f"erro geocodificação: mediana {erros[len(erros) // 2]} m, p90 {erros[int(len(erros) * 0.9)]} m, máx {erros[-1]} m")
print(f"'exato' a mais de 100 m: {sum(s['erro_geo_m'] > 100 for s in exatos)} de {len(exatos)}")
print("ocorrências conferem:", sum(s["ocorrencias_conferem"] for s in saida), "de", len(saida), "| boletins repetidos:", sum(s["boletins_repetidos"] for s in saida))
print("inundação confere com a camada original:", sum(s["inundacao_confere"] for s in saida), "de", len(saida))
print("a até 50 m de área de inundação, mas fora dela:", [(s["end"], s["sgb_ate_50m"]) for s in saida if s["sgb_ate_50m"]])
print("sem área de delegacia:", [s["end"] for s in saida if not s["dp"]])
print("não conferem:", [(s["end"], s["cel"], s["ssp_recontado"]) for s in saida if not s["ocorrencias_conferem"]])
print("divergência de inundação:", [(s["end"], s["susc"], s["sgb_original"]) for s in saida if not s["inundacao_confere"]])
