"""Agregados de ocorrências por circunscrição policial, e revisão dos 50 pontos mais repetidos.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_safety.py
Privacidade: categorias sensíveis só saem por ano na circunscrição, e contagem abaixo de 5 vira null.
Contagem é de registros, não de vítimas. Polígonos e população: dadoscrimesp-dados (CC BY-SA 4.0).
"""
import json
import pathlib

import duckdb

OUT = pathlib.Path("experiments/P2-atlas-vivo/public/gen")
CATEGORIAS = {  # id: (rótulo, condição SQL, sensível)
    "furto": ("Furto", "nat = 'FURTO - OUTROS'", False),
    "roubo": ("Roubo", "nat = 'ROUBO - OUTROS'", False),
    "furto_veiculo": ("Furto de veículo", "nat = 'FURTO DE VEÍCULO'", False),
    "roubo_veiculo": ("Roubo de veículo", "nat = 'ROUBO DE VEÍCULO'", False),
    "roubo_carga": ("Roubo de carga", "nat = 'ROUBO DE CARGA'", False),
    "lesao": ("Lesão corporal dolosa", "nat = 'LESÃO CORPORAL DOLOSA'", False),
    "tentativa": ("Tentativa de homicídio", "nat = 'TENTATIVA DE HOMICÍDIO'", True),
    "homicidio": ("Homicídio doloso", "nat in ('HOMICÍDIO DOLOSO', 'HOMICÍDIO DOLOSO POR ACIDENTE DE TRÂNSITO')", True),
    "latrocinio": ("Latrocínio", "nat = 'LATROCÍNIO'", True),
    "feminicidio": ("Feminicídio", "rubrica = 'Feminicídio'", True),
    "estupro": ("Estupro, incluindo de vulnerável", "nat in ('ESTUPRO', 'ESTUPRO DE VULNERÁVEL')", True),
}
con = duckdb.connect(config={"extension_directory": "data/tools/duckdb_ext"})
con.execute("load spatial")
con.execute("create table raw as select * from read_csv('data/derived/ssp_capital.csv', all_varchar=true)")
caso = " ".join(f"when {cond} then '{k}'" for k, (_, cond, _) in CATEGORIAS.items() if k != "feminicidio")
con.execute(f"""create table c as
with b as (select NATUREZA_APURADA nat, RUBRICA rubrica, NOME_DELEGACIA_CIRCUNSCRICAO dp,
  ANO_ESTATISTICA::int ano, MES_ESTATISTICA::int mes,
  try_cast(DATA_OCORRENCIA_BO as int) data_excel, try_cast(HORA_OCORRENCIA_BO as double) hora, DESC_PERIODO periodo,
  try_cast(replace(LATITUDE, ',', '.') as double) lat, try_cast(replace(LONGITUDE, ',', '.') as double) lon,
  upper(trim(coalesce(LOGRADOURO, ''))) rua, trim(coalesce(NUMERO_LOGRADOURO, '')) numero from raw)
select *, case {caso} end cat,
  case when hora is not null then case when hora < 0.25 then 0 when hora < 0.5 then 1 when hora < 0.75 then 2 else 3 end
       when periodo ilike '%madrugada%' then 0 when periodo ilike '%manh%' then 1
       when periodo ilike '%tarde%' then 2 when periodo ilike '%noite%' then 3 else 4 end faixa,
  case when data_excel > 40000 then isodow(date '1899-12-30' + data_excel) - 1 end dia
from b""")

# feminicídio é um recorte dos homicídios: conta nas duas categorias
con.execute("insert into c select * replace ('feminicidio' as cat) from c where rubrica = 'Feminicídio' and cat = 'homicidio'")
ultimo = con.execute("select max(ano * 12 + mes - 1) from c").fetchone()[0]
primeiro = con.execute("select min(ano * 12 + mes - 1) from c").fetchone()[0]
meses = [[m // 12, m % 12 + 1] for m in range(primeiro, ultimo + 1)]
n = len(meses)


def pequeno(v):
    return None if 0 < v < 5 else v


areas: dict[str, dict] = {}
cidade: dict[str, dict] = {}
for cat, (_, _, sensivel) in CATEGORIAS.items():
    serie = [0] * n
    por_dp: dict[str, list[int]] = {}
    for dp, m, q in con.execute(
            "select dp, ano * 12 + mes - 1, count(*) from c where cat = ? group by 1, 2", [cat]).fetchall():
        serie[m - primeiro] += q
        por_dp.setdefault(dp, [0] * n)[m - primeiro] += q
    dias = [0] * 7
    faixas = [0] * 5
    for d, f, q in con.execute(
            "select dia, faixa, count(*) from c where cat = ? and ano * 12 + mes - 1 > ? group by 1, 2",
            [cat, ultimo - 12]).fetchall():
        faixas[f] += q
        if d is not None:
            dias[d] += q
    cidade[cat] = {
        "serie": [pequeno(v) if sensivel else v for v in serie],
        "atual": sum(serie[-12:]), "anterior": sum(serie[-24:-12]),
        "dias": None if sensivel else dias, "faixas": None if sensivel else faixas,
    }
    for dp, valores in por_dp.items():
        areas.setdefault(dp, {})[cat] = {
            "atual": pequeno(sum(valores[-12:])), "anterior": pequeno(sum(valores[-24:-12])),
            "serie": None if sensivel else valores,
        }
    for dp in areas:
        areas[dp].setdefault(cat, {"atual": 0, "anterior": 0, "serie": None if sensivel else [0] * n})

# polígonos e população das circunscrições
info = {r[0]: r[1:] for r in con.execute(
    "select nome_oficial_ssp, codigo_delegacia, delegacia, try_cast(moradores_censo2022 as int) "
    "from read_csv('data/raw/ref/dc_delegacias.csv', all_varchar=true)").fetchall()}
geo = json.loads(pathlib.Path("data/raw/ref/dc_delegacias.geojson").read_text(encoding="utf-8"))
chaves = list(geo["features"][0]["properties"])
codigo = next(k for k in chaves if "codigo" in k.lower())
por_codigo = {v[0]: dp for dp, v in info.items()}
features = []
for f in geo["features"]:
    dp = por_codigo.get(str(f["properties"][codigo]).zfill(3))
    if dp in areas:
        features.append({"type": "Feature", "geometry": f["geometry"],
                         "properties": {"id": dp, "nome": info[dp][1], "moradores": info[dp][2]}})
casadas = {f["properties"]["id"] for f in features}
sem = sorted(set(areas) - casadas)
total = con.execute("select count(*) from c where cat is not null").fetchone()[0]
fora = con.execute("select count(*) from c where cat is not null and dp in (select unnest(?))", [sem]).fetchone()[0]
(OUT / "delegacias.geojson").write_text(json.dumps({"type": "FeatureCollection", "features": features},
                                                    ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(OUT / "seguranca.json").write_text(json.dumps({
    "meses": meses, "categorias": {k: {"nome": v[0], "sensivel": v[2]} for k, v in CATEGORIAS.items()},
    "cidade": cidade, "areas": {k: v for k, v in areas.items() if k in casadas},
    "semPoligono": {"circunscricoes": len(sem), "registros_pct": round(100 * fora / total, 1)},
}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
print("meses", n, "areas", len(features), "sem_poligono", len(sem), "pct", round(100 * fora / total, 1), "chaves_geo", chaves)
print({k: (v["atual"], v["anterior"]) for k, v in cidade.items()})

# revisão dos 50 pontos mais repetidos
con.execute("create table city as select st_union_agg(geom) g from st_read('data/raw/ref/municipio_3550308.geojson')")
top = con.execute("""
with p as (select lat, lon, count(*) n, count(distinct rua) ruas, mode(rua) rua, count(distinct numero) numeros,
             mode(numero) numero, count(distinct dp) dps, count(distinct ano) anos,
             round(100.0 * count(*) filter (where nat like 'FURTO%') / count(*)) furto_pct
           from c where lat between -24.01 and -23.35 and lon between -46.83 and -46.36 group by lat, lon)
select p.* from p, city where st_contains(city.g, st_point(p.lon, p.lat)) order by n desc, lat, lon limit 50""").fetchall()
pois = json.loads((OUT / "locais.json").read_text(encoding="utf-8")) if (OUT / "locais.json").exists() else []
linhas = ["lat;lon;registros;ruas;rua_modal;numeros;numero_modal;circunscricoes;anos;pct_furto"]
linhas += [";".join(str(v) for v in r) for r in top]
pathlib.Path("data/derived/v02/top50.csv").write_text("\n".join(linhas), encoding="utf-8")
for i, r in enumerate(top, 1):
    lat, lon = r[0], r[1]
    perto = sorted(((((a - lat) * 111320) ** 2 + ((o - lon) * 102000) ** 2) ** 0.5, t, nm)
                   for t, o, a, nm in (p[:4] for p in pois) if abs(a - lat) < 0.002 and abs(o - lon) < 0.002 and t in ("metro", "hospital", "universidade", "mercado", "parque", "praca"))[:2]
    print(i, r[2], "|", r[4][:34], "| nums", r[5], "modal", r[6], "| ruas", r[3], "|",
          ", ".join(f"{t} {nm[:28]} {int(d)}m" for d, t, nm in perto))
