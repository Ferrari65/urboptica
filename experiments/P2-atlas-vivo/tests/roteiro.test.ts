import assert from "node:assert/strict";
import { test } from "node:test";
import { codificar, decodificar, incluir, type Parada } from "../src/roteiro.ts";

const a: Parada = { nome: "Rua Exemplo, 10", ponto: [-46.65, -23.56] };

test("o link leva e traz o roteiro, inclusive nome com vírgula", () => assert.deepEqual(decodificar(`#${codificar([a])}`), [a]));
test("ponto fora da região ou mal formado é ignorado", () => {
  assert.deepEqual(decodificar("p=0,0,Fora&p=abc&p=-23.5,-46.6"), []);
});
test("não repete nem passa de oito", () => {
  assert.equal(incluir([a], a).length, 1);
  let r: Parada[] = [];
  for (let i = 0; i < 12; i++) r = incluir(r, { nome: `n${i}`, ponto: a.ponto });
  assert.equal(r.length, 8);
});
