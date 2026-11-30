"""Converte os XLSX da SSP-SP (capital) em um CSV único, só com a biblioteca padrão.

Uso: python ingest.py <pasta_xlsx> <saida.csv>
Valores são copiados sem correção; a limpeza acontece na análise.
"""
import csv
import pathlib
import re
import sys
import zipfile
from xml.etree.ElementTree import iterparse

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
COLUMNS = [
    "NUM_BO", "ANO_BO", "NOME_DELEGACIA", "DATA_OCORRENCIA_BO", "HORA_OCORRENCIA_BO",
    "DESC_PERIODO", "DESCR_TIPOLOCAL", "DESCR_SUBTIPOLOCAL", "BAIRRO", "LOGRADOURO",
    "NUMERO_LOGRADOURO", "LATITUDE", "LONGITUDE", "NOME_DELEGACIA_CIRCUNSCRICAO",
    "RUBRICA", "NATUREZA_APURADA", "MES_ESTATISTICA", "ANO_ESTATISTICA",
]
YEARS = (2024, 2025, 2026)
# A SSP muda o nome das colunas entre os anos.
ALIASES = {"NOME_DELEGACIA_CIRCUNSCRICAO": ("NOME_DELEGACIA_CIRCUNCRIÇÃO",)}
CITY_FIELDS = ("NOME_MUNICIPIO_CIRCUNSCRICAO", "NOME_MUNICIPIO_CIRCUNCRIÇÃO","NOME_MUNICIPIO_CIRCUNSCRIÇÃO", "NOME_MUNICIPIO", "CIDADE")


def column_index(ref: str) -> int:
    n = 0
    for char in re.match(r"[A-Z]+", ref).group():
        n = n * 26 + ord(char) - 64
    return n - 1


def shared_strings(book: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in book.namelist():
        return []
    out = []
    for _, el in iterparse(book.open("xl/sharedStrings.xml")):
        if el.tag == NS + "si":
            out.append("".join(t.text or "" for t in el.iter(NS + "t")))
            el.clear()
    return out


def sheet_rows(book, name, shared):
    for _, el in iterparse(book.open(name)):
        if el.tag != NS + "row":
            continue
        row = {}
        for cell in el.findall(NS + "c"):
            value = cell.find(NS + "v")
            if cell.get("t") == "inlineStr":
                text = "".join(t.text or "" for t in cell.iter(NS + "t"))
            elif value is None:
                text = ""
            elif cell.get("t") == "s":
                text = shared[int(value.text)]
            else:
                text = value.text
            row[column_index(cell.get("r"))] = text
        yield row
        el.clear()


def main(folder: str, target: str) -> None:
    with open(target, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["ARQUIVO", "ABA", *COLUMNS])
        for path in [pathlib.Path(folder) / f"SPDadosCriminais_{y}.xlsx" for y in YEARS]:
            book = zipfile.ZipFile(path)
            shared = shared_strings(book)
            sheets = sorted(n for n in book.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml", n))
            for sheet in sheets:
                rows = sheet_rows(book, sheet, shared)
                head = next(rows, {})
                index = {v.strip(): k for k, v in head.items()}
                for name, others in ALIASES.items():
                    for other in others:
                        if other in index:
                            index.setdefault(name, index[other])
                if "LATITUDE" not in index:
                    continue
                missing = [c for c in COLUMNS if c not in index]
                city_field = next(f for f in CITY_FIELDS if f in index)
                total = kept = 0
                for row in rows:
                    total += 1
                    if row.get(index[city_field], "").strip().upper() not in ("S.PAULO", "SÃO PAULO", "SAO PAULO"):
                        continue
                    kept += 1
                    writer.writerow([path.name, sheet.rsplit("/", 1)[1],
                                     *[row.get(index.get(c, -1), "") for c in COLUMNS]])
                print(path.name, sheet.rsplit("/", 1)[1], "linhas", total, "capital", kept,
                      "cidade=", city_field, "ausentes=", missing, "ncols=", len(head), flush=True)


if __name__ == "__main__":
    main(*sys.argv[1:3])
