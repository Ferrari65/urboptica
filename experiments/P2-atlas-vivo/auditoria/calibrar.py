"""Erro de posição da geocodificação por classe, e raio de incerteza calibrado.

Uso, na raiz: .venv/Scripts/python -X utf8 experiments/P2-atlas-vivo/auditoria/calibrar.py
Referência: endereço com número no OpenStreetMap (não é verdade absoluta; mede discordância).
Saídas: calibracao.json (raios por classe) e estatisticas.json (para a aba de qualidade).
"""
import json
import math
import pathlib
import statistics

A = pathlib.Path("experiments/P2-atlas-vivo/auditoria")
g = json.loads((A / "geocod300.json").read_text(encoding="utf-8"))


def geodesica(a, b):
    p1, p2 = math.radians(a[1]), math.radians(b[1])
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return 2 * 6371008.8 * math.asin(math.sqrt(h))


def pct(v, p):
    v = sorted(v)
    k = (len(v) - 1) * p
    i = int(k)
    return v[i] + (v[min(i + 1, len(v) - 1)] - v[i]) * (k - i)


def resumo(v):
    return {"n": len(v), "mediana": round(pct(v, .5)), "media": round(statistics.mean(v)), "p75": round(pct(v, .75)),
            "p90": round(pct(v, .9)), "p95": round(pct(v, .95)), "max": round(max(v)),
            "ate_25m": round(sum(x <= 25 for x in v) / len(v) * 100), "acima_100m": round(sum(x > 100 for x in v) / len(v) * 100)}


for x in g:
    x["erro"] = geodesica(x["geo"], [x["lng"], x["lat"]]) if x["geo"] else None
    x["salto"] = x.get("salto") if x.get("salto") is not None else (abs(x["numero"] - x["numero_usado"]) if x["numero_usado"] is not None else None)
    # classe proposta: exato pelo cadastro; vizinho próximo (até 20 números); vizinho distante
    # mesma regra da tela (src/confianca.ts): nome que não bate ou homônimo vai para a classe incerta
    x["classe"] = (None if not x["geo"] else "estimado" if x.get("nome_parcial") or x.get("ambiguo")
                   else "exato" if x["prec"] == "exato"
                   else "vizinho" if x["salto"] is not None and x["salto"] <= 20 else "estimado")

ok = [x for x in g if x["erro"] is not None]
saida = {"amostra": len(g), "sem_resultado": sum(not x["geo"] for x in g), "geral": resumo([x["erro"] for x in ok]), "por_classe_atual": {}, "por_classe_nova": {},
         "por_nivel": {}, "por_estrato": {}, "histograma": {}}
for c in ("exato", "aproximado"):
    saida["por_classe_atual"][c] = resumo([x["erro"] for x in ok if x["prec"] == c])
for c in ("exato", "vizinho", "estimado"):
    v = [x["erro"] for x in ok if x["classe"] == c]
    if v:
        saida["por_classe_nova"][c] = resumo(v)
for nv in sorted({x["nivel"] for x in ok if x["nivel"] is not None}):
    saida["por_nivel"][str(nv)] = resumo([x["erro"] for x in ok if x["nivel"] == nv])
for e in sorted({x["estrato"] for x in ok}):
    saida["por_estrato"][e] = resumo([x["erro"] for x in ok if x["estrato"] == e])
faixas = [0, 10, 25, 50, 100, 200, 500, 1000, 10**9]
for c in ("exato", "vizinho", "estimado"):
    v = [x["erro"] for x in ok if x["classe"] == c]
    saida["histograma"][c] = [sum(faixas[i] <= e < faixas[i + 1] for e in v) for i in range(len(faixas) - 1)]
saida["faixas"] = ["<10", "10–25", "25–50", "50–100", "100–200", "200–500", "500 m–1 km", ">1 km"]
saida["maiores"] = sorted(({"end": f'{x["rua"]}, {x["numero"]}', "sub": x["sub"], "erro": round(x["erro"]), "prec": x["prec"], "nivel": x["nivel"],
                            "usado": x["numero_usado"], "achado": x["achado_rua"]} for x in ok), key=lambda y: -y["erro"])[:15]
# raio de incerteza: percentil 90 da classe, calculado na metade par da amostra e conferido na metade ímpar
for i, x in enumerate(g):
    x["metade"] = i % 2
raios, cobertura = {}, {}
for c in saida["por_classe_nova"]:
    treino = [x["erro"] for x in ok if x["classe"] == c and x["metade"] == 0]
    teste = [x["erro"] for x in ok if x["classe"] == c and x["metade"] == 1]
    if len(treino) >= 10:
        raios[c] = int(math.ceil(pct(treino, .9) / 10) * 10)
        cobertura[c] = {"n_teste": len(teste), "dentro_do_raio": round(sum(e <= raios[c] for e in teste) / len(teste) * 100) if teste else None}
saida["raios"] = raios
saida["validacao_cruzada"] = cobertura
(A / "estatisticas.json").write_text(json.dumps(saida, ensure_ascii=False, indent=1), encoding="utf-8")
pathlib.Path("experiments/P2-atlas-vivo/public/gen/qualidade.json").write_text(json.dumps(saida, ensure_ascii=False), encoding="utf-8")
pathlib.Path("experiments/P2-atlas-vivo/src/calibracao.json").write_text(json.dumps({"raios": raios, "n": len(ok), "data": "01/12/2026"}), encoding="utf-8")
print(json.dumps({k: saida[k] for k in ("amostra", "sem_resultado", "geral", "por_classe_atual", "por_classe_nova", "por_nivel", "por_estrato", "raios", "validacao_cruzada")}, ensure_ascii=False, indent=1))
print("maiores erros:")
for m in saida["maiores"][:12]:
    print(m)
