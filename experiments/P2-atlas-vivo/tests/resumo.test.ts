import assert from "node:assert/strict";
import { test } from "node:test";
import { doLink, paraLink } from "../src/guardar.ts";
import { resumir, type Entrada } from "../src/resumo.ts";

const base: Entrada = {
  mercado: 4, farmacia: null, estacao: { nome: "Exemplo", metros: 302 }, destinos: [], riscos: [],
  seguranca: null, venda: null,
};
const de = (tema: string, e: Entrada) => resumir(e).filter((i) => i.tema === tema);

test("fora do polígono nunca vira 'sem risco'", () => {
  const [agua] = de("Água", base);
  assert.equal(agua.tom, "neutro");
  assert.match(agua.detalhe, /não garante/);
  assert.equal(de("Água", { ...base, riscos: null })[0].tom, "semdado");
});
test("sem registro é 'sem dado', não serviço ausente", () => {
  const farmacia = de("No dia a dia", base)[1];
  assert.equal(farmacia.tom, "semdado");
  assert.match(farmacia.detalhe, /Pode existir/);
});
test("segurança sem área não é segurança boa", () => assert.equal(de("Ocorrências", base)[0].tom, "semdado"));
test("alta pede atenção e queda não é chamada de segura", () => {
  const com = (variacao: number) => de("Ocorrências", { ...base, seguranca: { area: "1º DP", atual: 100, variacao } })[0];
  assert.equal(com(12).tom, "atencao");
  assert.equal(com(-12).tom, "neutro");
});
test("link vai e volta, e recusa ponto fora da região", () => {
  const s = { nome: "Rua Exemplo, 10", lat: -23.55, lng: -46.64 };
  assert.deepEqual(doLink(new URL(paraLink("http://x/", s)).hash), s);
  assert.equal(doLink("#lat=0&lng=0"), null);
});
