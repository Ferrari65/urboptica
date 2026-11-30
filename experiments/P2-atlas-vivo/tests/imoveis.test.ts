import assert from "node:assert/strict";
import { test } from "node:test";
import { mudanca, valor, type Serie } from "../src/imoveis.ts";

const s: Serie = { "2020": [100, 4000, 5000, 400000], "2025": [120, 5000, 5100, 480000] };

test("lê a métrica pedida", () => {
  assert.equal(valor(s, "2025", "vendas"), 120);
  assert.equal(valor(s, "2025", "corrigido"), 5100);
});
test("ano sem dado é nulo, não zero", () => assert.equal(valor(s, "2010", "m2"), null));
test("compara com cinco anos antes, nominal e corrigido", () => {
  assert.equal(mudanca(s, "2025", "m2"), 25);
  assert.equal(mudanca(s, "2025", "corrigido"), 2);
  assert.equal(mudanca(s, "2020", "m2"), null);
});
