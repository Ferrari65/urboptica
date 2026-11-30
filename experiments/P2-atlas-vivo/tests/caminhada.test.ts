import assert from "node:assert/strict";
import { test } from "node:test";
import { alcance, caminho, maisProximo, montar, trechos } from "../src/caminhada.ts";

// quadra fictícia: um L entre (0,0), (100,0) e (100,100), e um ponto solto
const x = -4_664_000;
const y = -2_355_000;
const rede = montar([[x, y, x + 100, y], [x + 100, y, x + 100, y + 100], [x + 900, y, x + 950, y]]);

test("segue a rede, não a linha reta", () => {
  const a = alcance(rede, 0, 1000);
  const reta = Math.hypot(111.32, 111.32 * Math.cos(23.55 * (Math.PI / 180)));
  assert.ok(a.metros[2] > reta * 1.3);
  assert.equal(caminho(rede, a, 2).length, 3);
});
test("não alcança o que está desconectado", () => {
  assert.equal(alcance(rede, 0, 10_000).metros[3], Infinity);
});
test("respeita o limite", () => {
  const a = alcance(rede, 0, 120);
  assert.equal(a.metros[2], Infinity);
  assert.equal(trechos(rede, a).length, 1);
});
test("ponto longe de qualquer rua não tem origem", () => {
  assert.equal(maisProximo(rede, x, y + 5000), null);
  assert.equal(maisProximo(rede, x + 5, y), 0);
});
