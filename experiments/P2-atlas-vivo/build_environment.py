"""Alagamentos e riscos: suscetibilidade e setores de risco do SGB e histórico do CGE por subprefeitura.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_environment.py
Entradas em data/raw/ambiente. Histórico do CGE por subprefeitura (granularidade da fonte), sem geocodificar pontos.
Suscetibilidade não é previsão; área sem polígono não é área sem risco.
"""
import collections
import gzip
import html
import json
import pathlib
import re
import unicodedata

import duckdb

RAW = pathlib.Path("data/raw/ambiente")
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
con.execute("create table city as select st_union_agg(geom) g from st_read('data/raw/ref/municipio_3550308.geojson')")
write = lambda name, features: (OUT / name).write_text(
    json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")


def recortar(arquivo: str, campo: str):
    """une por classe, recorta no município e simplifica (cerca de 15 m)"""
    return con.execute(f"""
      select classe, st_asgeojson(st_reduceprecision(st_simplifypreservetopology(
               st_collectionextract(st_intersection(st_union_agg(st_collectionextract(st_makevalid(geom), 3)), any_value(g)), 3), 0.00015), 0.00001)),
             max(ano)
      from (select {campo} classe, geom, try_cast(ano as int) ano from st_read('{(RAW / arquivo).as_posix()}')) a, city
      where st_intersects(geom, g) group by classe""").fetchall()


feats, resumo = [], {}
for tipo, arquivo in (("inundacao", "sgb_inundacao.geojson"), ("enxurrada", "sgb_enxurrada.geojson"),
                      ("corrida", "sgb_corrida_de_massa.geojson")):
    for classe, geom, ano in recortar(arquivo, "classe"):
        g = json.loads(geom)
        if g.get("coordinates"):
            feats.append({"type": "Feature", "geometry": g, "properties": {"tipo": tipo, "classe": classe, "ano": ano}})
    resumo[tipo] = sorted({f["properties"]["classe"] for f in feats if f["properties"]["tipo"] == tipo})
write("suscetibilidade.geojson", feats)

setores = json.loads((RAW / "sgb_risco.geojson").read_text(encoding="utf-8"))["features"]
campos = list(setores[0]["properties"])
dentro = []
for f in setores:
    ok = con.execute("select st_intersects(st_geomfromgeojson(?), g) from city", [json.dumps(f["geometry"])]).fetchone()[0]
    if ok:
        p = {k.lower(): v for k, v in f["properties"].items()}
        dentro.append({"type": "Feature", "geometry": f["geometry"], "properties": {
            "tipologia": next((str(v) for k, v in p.items() if "tipol" in k and v), ""),
            "grau": next((str(v) for k, v in p.items() if "grau" in k and v), ""),
            "local": next((str(v) for k, v in p.items() if k in ("local", "bairro") and v), "")}})
write("setores_risco.geojson", dentro)

# histórico do CGE: vale a coleta mais recente de cada dia
dias: dict[str, pathlib.Path] = {}
for f in sorted((RAW / "cge").rglob("*.html.gz")):
    dias["-".join(f.parts[-4:-1])] = f


def chave(nome: str) -> str:
    return re.sub(r"[^A-Z]", "", unicodedata.normalize("NFD", nome).encode("ascii", "ignore").decode().upper())


contagem: dict[str, collections.Counter] = collections.defaultdict(collections.Counter)
intransitavel = collections.Counter()
mensal = collections.Counter()
falhas = 0
for data, arquivo in dias.items():
    bruto = gzip.decompress(arquivo.read_bytes())
    try:
        texto = bruto.decode("utf-8")
    except UnicodeDecodeError:
        texto = bruto.decode("latin-1")
    ano = int(data[:4])
    blocos = re.split(r'<td class="bairro[^"]*">', texto)[1:]
    achados = 0
    for bloco in blocos:
        nome = html.unescape(re.sub(r"<[^>]+>", " ", bloco.split("</td>")[0])).strip()
        n = len(re.findall(r'class="arial-descr-alag col-local"', bloco))
        contagem[chave(nome)][ano] += n
        intransitavel[ano] += len(re.findall(r'class="(?:in)?ativo-intransitavel"', bloco))
        achados += n
    mensal[data[:7]] += achados
    if not achados and "registros de alagamentos" not in texto:
        falhas += 1

sub = json.loads((RAW / "subprefeituras.geojson").read_text(encoding="utf-8"))
nome_campo = next(k for k, v in sub["features"][0]["properties"].items()
                  if isinstance(v, str) and ("nome" in k.lower() or "nm_" in k.lower()))
areas, casadas = [], set()
for f in sub["features"]:
    nome = f["properties"][nome_campo]
    k = chave(nome)
    # o CGE usa nomes curtos: casa pelo começo (ex.: "Santana" e "Santana-Tucuruvi")
    curtas = {"ARICANDUVAFORMOSACARRAO": "ARICANDUVAVILAFORMOSA", "FREGUESIABRASILANDIA": "FREGUESIADOO"}
    k = curtas.get(k) or next((c for c in sorted(contagem, key=len, reverse=True) if c == k or k.startswith(c) or c.startswith(k)), k)
    casadas.add(k)
    g = con.execute("select st_asgeojson(st_reduceprecision(st_simplifypreservetopology(st_transform(st_geomfromgeojson(?), 'EPSG:31983', 'EPSG:4326', always_xy := true), 0.0002), 0.00001))",
                    [json.dumps(f["geometry"])]).fetchone()[0]
    areas.append({"type": "Feature", "geometry": json.loads(g),
                  "properties": {"id": k, "nome": nome.title(), "anos": dict(contagem.get(k, {}))}})
write("subprefeituras.geojson", areas)
anos = collections.Counter()
for c in contagem.values():
    anos.update(c)
(OUT / "alagamentos.json").write_text(json.dumps({
    "anos": dict(sorted(anos.items())), "mensal": dict(sorted(mensal.items())),
    "intransitaveis": dict(sorted(intransitavel.items())), "primeiro": min(dias), "ultimo": max(dias),
    "dias": len(dias), "setores": len(dentro),
}), encoding="utf-8")
print("poligonos", len(feats), resumo, "setores_risco", len(dentro), "campos", campos[:12])
print("dias", len(dias), min(dias), max(dias), "dias_sem_leitura", falhas, "por_ano", dict(sorted(anos.items())))
print("subpref", len(areas), "campo", nome_campo, "nomes_cge_sem_area", sorted(set(contagem) - casadas))
