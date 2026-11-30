import assert from "node:assert/strict";
import { test } from "node:test";
import { atende, prefsIniciais } from "../src/prefs.ts";
import { servicos, type Lugar } from "../src/score.ts";

const lugar: Lugar = {
  minutos: null, trilho: null, posicaoRegistros: null,
  servicos: Object.fromEntries(servicos.map((s) => [s, [s === "parque" ? null : 600, 1]])) as Lugar["servicos"],
};

test("sem exigência, tudo passa", () => assert.ok(atende(lugar, prefsIniciais, true)));
test("respeita o limite de caminhada", () => {
  assert.ok(atende(lugar, { ...prefsIniciais, precisa: ["mercado"], minutos: 10 }, false));
  assert.ok(!atende(lugar, { ...prefsIniciais, precisa: ["mercado"], minutos: 5 }, false));
});
test("falta de dado não cumpre a exigência", () => {
  assert.ok(!atende(lugar, { ...prefsIniciais, precisa: ["parque"] }, false));
  assert.ok(!atende(lugar, { ...prefsIniciais, precisa: ["trilho"] }, false));
});
test("filtro de inundação elimina só quando pedido", () => {
  assert.ok(!atende(lugar, { ...prefsIniciais, foraDeInundacao: true }, true));
  assert.ok(atende(lugar, { ...prefsIniciais, foraDeInundacao: true }, false));
});
