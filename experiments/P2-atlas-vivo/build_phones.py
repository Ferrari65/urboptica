"""Roubo e furto de celulares por área de delegacia, a partir das planilhas "CelularesSubtraidos" da SSP-SP.

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_phones.py
A planilha tem uma linha por objeto: contamos boletins distintos. Só saem totais por delegacia e mês,
sem nenhum dado de pessoa, aparelho ou endereço. Não somar com a base geral: os boletins se repetem lá.
"""
import collections
import csv
import datetime
import json
import pathlib
import re
import sys
import zipfile

sys.path.insert(0, "experiments/V02-ssp-coordenadas")
from ingest import shared_strings, sheet_rows  # noqa: E402

ANOS = (2024, 2025, 2026)
# a primeira cópia de 2026 falhava no CRC; vale a baixada em 12/2026
PASTAS = {2026: "data/raw/ssp_2026_nov"}
CACHE = pathlib.Path("data/derived/celulares.csv")
CAMPOS = ["ID_DELEGACIA", "ANO_BO", "NUM_BO", "DATA_OCORRENCIA_BO", "NOME_DELEGACIA_CIRC", "NOME_MUNICIPIO_CIRC",
          "RUBRICA", "DESCR_TIPO_OBJETO", "DESCR_SUBTIPO_OBJETO"]


def extrair():
    with CACHE.open("w", newline="", encoding="utf-8") as destino:
        saida = csv.writer(destino)
        saida.writerow(["BASE", *CAMPOS])
        for ano in ANOS:
            livro = zipfile.ZipFile(f"{PASTAS.get(ano, 'data/raw/ssp_celular')}/CelularesSubtraidos_{ano}.xlsx")
            textos = shared_strings(livro)
            for aba in sorted(n for n in livro.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml", n)):
                linhas = sheet_rows(livro, aba, textos)
                indice = {v.strip(): k for k, v in next(linhas, {}).items()}
                if "NUM_BO" not in indice or "NOME_DELEGACIA_CIRC" not in indice:
                    continue
                faltam = [c for c in CAMPOS if c not in indice]
                assert not faltam, (ano, faltam)
                n = 0
                for linha in linhas:
                    if linha.get(indice["NOME_MUNICIPIO_CIRC"], "").strip().upper() != "S.PAULO":
                        continue
                    saida.writerow([ano, *[linha.get(indice[c], "") for c in CAMPOS]])
                    n += 1
                print(ano, aba, "linhas na capital:", n, flush=True)


def data(valor: str):
    try:
        return datetime.date(1899, 12, 30) + datetime.timedelta(days=int(float(valor)))
    except ValueError:
        try:
            return datetime.date.fromisoformat(valor[:10])
        except ValueError:
            return None


if not CACHE.exists():
    extrair()
linhas = [l for l in csv.DictReader(CACHE.open(encoding="utf-8")) if int(l["BASE"]) in ANOS]
print("linhas:", len(linhas))
for campo in ("RUBRICA", "DESCR_TIPO_OBJETO", "DESCR_SUBTIPO_OBJETO"):
    print(campo, collections.Counter(l[campo] for l in linhas).most_common(6))

vistos, contagem, sem_data = set(), collections.Counter(), 0
for l in linhas:
    rubrica = l["RUBRICA"].lower()
    tipo = "roubo" if rubrica.startswith("roubo") else "furto" if rubrica.startswith("furto") else None
    if not tipo or "celular" not in f'{l["DESCR_TIPO_OBJETO"]} {l["DESCR_SUBTIPO_OBJETO"]}'.lower():
        continue
    chave = (l["ID_DELEGACIA"], l["ANO_BO"], l["NUM_BO"])
    if chave in vistos:
        continue
    vistos.add(chave)
    quando = data(l["DATA_OCORRENCIA_BO"])
    if quando is None or quando.year not in ANOS:
        sem_data += 1
        continue
    contagem[(l["NOME_DELEGACIA_CIRC"].strip(), quando.year, quando.month, tipo)] += 1

areas = {f["properties"]["id"] for f in json.loads(pathlib.Path("experiments/P2-atlas-vivo/public/gen/delegacias.geojson").read_text(encoding="utf-8"))["features"]}
seg = json.loads(pathlib.Path("experiments/P2-atlas-vivo/public/gen/seguranca.json").read_text(encoding="utf-8"))
meses = [m for m in seg["meses"] if m[0] in ANOS]
por_dp = collections.defaultdict(lambda: {"roubo": [0] * len(meses), "furto": [0] * len(meses)})
cidade = {"roubo": [0] * len(meses), "furto": [0] * len(meses)}
posicao = {tuple(m): i for i, m in enumerate(meses)}
for (dp, ano, mes, tipo), n in contagem.items():
    i = posicao.get((ano, mes))
    if i is None:
        continue
    cidade[tipo][i] += n
    por_dp[dp][tipo][i] += n

# mesma identificação de área usada no restante do painel
achadas = areas & set(por_dp)
print(f"boletins: {len(vistos)}; sem data válida ou anteriores a 2024: {sem_data}")
print(f"delegacias com área desenhada: {len(achadas)} de {len(areas)}; nomes sem área: {sorted(set(por_dp) - areas)[:12]}")
print("cidade, soma por tipo:", {t: sum(v) for t, v in cidade.items()}, "meses:", meses[0], meses[-1])
print("últimos 6 meses:", {t: v[-6:] for t, v in cidade.items()})
pathlib.Path("experiments/P2-atlas-vivo/public/gen/celulares.json").write_text(
    json.dumps({"meses": meses, "cidade": cidade, "areas": {dp: por_dp[dp] for dp in achadas}}, separators=(",", ":")),
    encoding="utf-8")
