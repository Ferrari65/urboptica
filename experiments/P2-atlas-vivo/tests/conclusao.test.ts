import assert from "node:assert/strict";
import { test } from "node:test";
import { conclusao } from "../src/conclusao.ts";
import { resumir, type Entrada } from "../src/resumo.ts";

const base: Entrada = {
  mercado: 3, farmacia: 25, estacao: { nome: "Exemplo", metros: 300 }, destinos: [], riscos: [],
  seguranca: null, venda: null,
};

test("diz o que ajuda, o que pesa e o que falta", () => {
  assert.equal(conclusao(resumir(base)),
    "A favor: perto de metrô ou trem e mercado perto. Atenção: farmácia longe. Sem dado em 2 itens.");
});
test("nunca chama o lugar de seguro nem de livre de alagamento", () => {
  const frase = conclusao(resumir({ ...base, seguranca: { area: "1º DP", atual: 10, variacao: -30 } }));
  assert.doesNotMatch(frase, /segur|alag/i);
});
