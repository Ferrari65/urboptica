"""Aluguel de referência a partir do informe FipeZAP (texto extraído do PDF).

Uso, na raiz: .venv/Scripts/python experiments/P2-atlas-vivo/build_rent.py
Entrada: data/derived/fipezap.txt (pdftotext -layout). Saída fora do Git: a Fipe reserva os direitos.
O informe traz só bairros representativos; nenhum outro bairro é estimado.
"""
import json
import pathlib
import re

text = pathlib.Path("data/derived/fipezap.txt").read_text(encoding="utf-8")
city = re.search(r"^\s*São Paulo\s+SP\s+\S+%\s+\S+%\s+\S+%\s+([+-][\d,]+)%\s+([\d,]+)", text, re.M)
# a primeira lista de bairros do informe é a de São Paulo; termina na nota da Fipe
start = text.index("PINHEIROS")
section = text[text.rindex("\n", 0, start):text.index("a Fipe não divulga", start)]
number = lambda s: float(s.replace(".", "").replace(",", "."))
rows = [
    {"bairro": name.strip().title(), "m2": number(price), "var12": number(change)}
    for name, price, change in re.findall(r"([A-ZÀ-Ú][A-ZÀ-Ú ]+?)\s+R\$ ([\d.,]+) /m²\s+([+-]\d+,\d)%", section)
]
assert city and len(rows) == 10, (city, len(rows))
out = {
    "referencia": "10/2026",
    "url": "https://downloads.fipe.org.br/indices/fipezap/fipezap-202610-residencial-locacao.pdf",
    "cidade": {"m2": number(city.group(2)), "var12": number(city.group(1))},
    "bairros": rows,
}
pathlib.Path("experiments/P2-atlas-vivo/public/gen/aluguel.json").write_text(
    json.dumps(out, ensure_ascii=False), encoding="utf-8")
print(out["cidade"], [(r["bairro"], r["m2"], r["var12"]) for r in rows])
