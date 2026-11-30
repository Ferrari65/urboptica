"""Índice estático de endereços a partir do CNEFE (Censo 2022), município de São Paulo.

Uso, na raiz: .venv/Scripts/python experiments/V05-geocodificacao/build_index.py
Saída (fora do Git, licença pendente) em experiments/P2-atlas-vivo/public/gen/enderecos/:
  ruas.json        [nome, bairro, cep, menor, maior, lat, lon] por id (posição na lista)
  n/<bloco>.json   {id: [[numero, lat, lon, nivel], ...]}   bloco = id // 200
  r/<x>_<y>.json   [[id, numero, lat, lon], ...]            grade de 0,005 grau (busca reversa)
Coordenadas em graus * 1e5 (cerca de 1 m). Nenhum complemento ou nome de morador é copiado.
nivel = menor NV_GEO_COORD do CNEFE no número (1 é o mais preciso).
"""
import json
import math
import pathlib
import shutil
import time

import duckdb

OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen/enderecos")
SRC = "data/derived/cnefe/3550308_SAO_PAULO.csv"
t0 = time.perf_counter()
con = duckdb.connect()
con.execute(f"""create table e as select
  trim(regexp_replace(concat_ws(' ', NOM_TIPO_SEGLOGR, NOM_TITULO_SEGLOGR, NOM_SEGLOGR), '\\s+', ' ', 'g')) rua,
  COD_DISTRITO distrito, DSC_LOCALIDADE bairro, CEP cep,
  try_cast(NUM_ENDERECO as int) num, try_cast(LATITUDE as double) lat, try_cast(LONGITUDE as double) lon,
  try_cast(NV_GEO_COORD as int) nivel
from read_csv('{SRC}', delim=';', all_varchar=true, header=true)""")
# um número por rua e distrito; usa só as coordenadas do melhor nível disponível; mediana resiste a erros
con.execute("""create table p as
with best as (select *, min(nivel) over (partition by rua, distrito, num) melhor from e
              where num > 0 and lat is not null and rua <> '')
select rua, distrito, num, median(lat) lat, median(lon) lon, min(nivel) nivel
from best where nivel = melhor group by all""")
con.execute("""create table s as select row_number() over (order by rua, distrito) - 1 id, * from (
  select rua, distrito, mode(bairro) bairro, mode(cep) cep, min(num) menor, max(num) maior, median(lat) lat, median(lon) lon
  from e join (select distinct rua, distrito from p) using (rua, distrito) where num > 0 group by rua, distrito)""")

e5 = lambda v: round(v * 1e5)
if OUT.exists():
    shutil.rmtree(OUT)
(OUT / "n").mkdir(parents=True)
(OUT / "r").mkdir()
dump = lambda path, data: path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

ruas = [[r, b or "", c or "", lo, hi, e5(la), e5(ln)] for r, b, c, lo, hi, la, ln in con.execute(
    "select rua, bairro, cep, menor, maior, lat, lon from s order by id").fetchall()]
dump(OUT / "ruas.json", ruas)
ceps: dict[str, list[int]] = {}
for cep, ident in con.execute("select distinct e.cep, s.id from e join s using (rua, distrito) where e.cep is not null order by 1, 2").fetchall():
    ceps.setdefault(cep, []).append(ident)
dump(OUT / "ceps.json", ceps)

blocks: dict[int, dict[int, list]] = {}
grid: dict[tuple[int, int], list] = {}
total = 0
for ident, num, lat, lon, nivel in con.execute(
        "select id, num, p.lat, p.lon, nivel from p join s using (rua, distrito) order by id, num").fetchall():
    total += 1
    blocks.setdefault(ident // 200, {}).setdefault(ident, []).append([num, e5(lat), e5(lon), nivel])
    grid.setdefault((math.floor(lon / 0.005), math.floor(lat / 0.005)), []).append([ident, num, e5(lat), e5(lon)])
for key, value in blocks.items():
    dump(OUT / "n" / f"{key}.json", value)
for (x, y), value in grid.items():
    dump(OUT / "r" / f"{x}_{y}.json", value)

size = sum(f.stat().st_size for f in OUT.rglob("*.json"))
print("ruas", len(ruas), "numeros", total, "blocos", len(blocks), "celulas", len(grid),
      "ceps", len(ceps), "MB", round(size / 1e6), "ruas_MB", round((OUT / "ruas.json").stat().st_size / 1e6, 1),
      "s", round(time.perf_counter() - t0))
