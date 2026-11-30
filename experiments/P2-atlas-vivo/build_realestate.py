"""Preço real de venda por distrito (ITBI), de itbisp/itbi-sp-dados (CC BY 4.0), com limites da Urbis (CC BY-SA 4.0).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_realestate.py
Valores declarados na compra, residenciais; área construída do IPTU (m² menor que o de anúncio).
"""
import csv
import json
import pathlib
import re
import unicodedata

import duckdb

RAW = pathlib.Path("data/raw/itbi")
OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")


def chave(nome: str) -> str:
    return re.sub(r"[^A-Z]", "", unicodedata.normalize("NFD", nome).encode("ascii", "ignore").decode().upper())


series: dict[str, dict] = {}
for row in csv.DictReader(open(RAW / "itbisp/dados/m2_por_distrito_ano.csv", encoding="utf-8")):
    series.setdefault(chave(row["distrito"]), {})[row["ano"]] = [
        int(row["vendas"]), round(float(row["m2_mediano"])), round(float(row["m2_mediano_ipca"])), round(float(row["valor_mediano"]))]
cidade = {r["ano"]: [int(r["vendas"]), round(float(r["m2_mediano"])), round(float(r["m2_mediano_ipca"])), round(float(r["valor_mediano"]))]
          for r in csv.DictReader(open(RAW / "itbisp/dados/cidade_por_ano.csv", encoding="utf-8"))}

con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
geo = json.loads((RAW / "distritos.geojson").read_text(encoding="utf-8"))
campo = next(k for k, v in geo["features"][0]["properties"].items() if isinstance(v, str) and ("nome" in k.lower() or "nm_" in k.lower()))
metrico = abs(geo["features"][0]["geometry"]["coordinates"][0][0][0] if geo["features"][0]["geometry"]["type"] == "Polygon"
              else geo["features"][0]["geometry"]["coordinates"][0][0][0][0]) > 180
features, usadas = [], set()
for f in geo["features"]:
    nome = f["properties"][campo]
    expr = "st_geomfromgeojson(?)"
    if metrico:
        expr = f"st_transform({expr}, 'EPSG:31983', 'EPSG:4326', always_xy := true)"
    g, x, y = con.execute(
        f"select st_asgeojson(st_reduceprecision(st_simplifypreservetopology(g, 0.00015), 0.00001)), st_x(st_pointonsurface(g)), st_y(st_pointonsurface(g)) from (select {expr} g)",
        [json.dumps(f["geometry"])]).fetchone()
    k = chave(nome)
    usadas.add(k)
    features.append({"type": "Feature", "geometry": json.loads(g),
                     "properties": {"id": k, "nome": nome.title(), "centro": [round(x, 5), round(y, 5)], "anos": series.get(k, {})}})
(OUT / "distritos.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(OUT / "imoveis.json").write_text(json.dumps({"cidade": cidade, "ultimo": "07/09/2026"}), encoding="utf-8")
print("distritos", len(features), "com_dado", sum(bool(f["properties"]["anos"]) for f in features),
      "sem_poligono", sorted(set(series) - usadas), "sem_serie", sorted(usadas - set(series)))
