"""Gera a tabela da amostra em Markdown a partir de resultado_conferido.json."""
import json
import pathlib

r = json.loads(pathlib.Path("experiments/P2-atlas-vivo/auditoria/resultado_conferido.json").read_text(encoding="utf-8"))
print("| Subprefeitura | Endereço | Precisão | Erro vs OSM | Delegacia | Inundação (tela = SGB) | Ocorrências (tela = SSP) | Estação, reta / ruas | Horário oficial |")
print("|---|---|---|---|---|---|---|---|---|")
for x in r:
    erro = "—" if x["erro_geo_m"] is None else f'{x["erro_geo_m"]} m' + (" ⚠" if x["erro_geo_m"] > 100 else "")
    inund = ", ".join(s.split(":")[1] for s in x["susc"]) or "fora"
    if x["sgb_ate_50m"]:
        inund += f' (a menos de 50 m: {", ".join(x["sgb_ate_50m"])})'
    oc = "/".join("<5" if v is None else str(v) for v in (x["cel"] or [])) or "—"
    pe = f'{x["est_pe"]} m' if x["est_pe"] is not None else "> 2 km ou sem rua"
    h = "; ".join(p.split(":", 1)[1] for p in x["horario"].split(" | "))
    print(f'| {x["sub"]} | {x["end"]} | {x["prec"]} | {erro} | {x["dp"] or "**sem área**"} | {inund} {"✓" if x["inundacao_confere"] else "✗"} | {oc} {"✓" if x["ocorrencias_conferem"] else "✗"} | {x["est"]}, {x["est_reta"]} m / {pe} | {h} |')
