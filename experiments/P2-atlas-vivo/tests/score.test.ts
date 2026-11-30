import assert from "node:assert/strict";
import { test } from "node:test";
import { nota, pesosIniciais, valores, type Lugar, type Pesos } from "../src/score.ts";

const bom: Lugar = {
  minutos: 10, metrosTrilho: 200, posicaoRegistros: 0,
  servicos: { mercado: 9, farmacia: 9, saude: 9, escola: 9, parque: 9, academia: 9 },
};
const zero: Pesos = { ...pesosIniciais, tempo: 0, trilho: 0, mercado: 0, farmacia: 0, saude: 0, escola: 0, parque: 0 };

test("lugar que atende tudo tira 100", () => assert.equal(nota(bom, pesosIniciais, 45), 100));
test("acima do tempo máximo fica fora", () => assert.equal(nota({ ...bom, minutos: 46 }, pesosIniciais, 45), null));
test("sem nenhum peso não há nota", () => assert.equal(nota(bom, zero, 45), null));
test("registros só contam quando a pessoa pede", () => {
  const muitos = { ...bom, posicaoRegistros: 1 };
  assert.equal(nota(muitos, pesosIniciais, 45), 100);
  assert.equal(nota(muitos, { ...zero, registros: 3 }, 45), 0);
});
test("sem destino, o tempo não entra na média", () => {
  assert.equal(valores({ ...bom, minutos: null }, 45).tempo, undefined);
  assert.equal(nota({ ...bom, minutos: null }, pesosIniciais, 45), 100);
});
test("valores ficam entre 0 e 1", () => {
  const longe = { ...bom, metrosTrilho: 9000, minutos: 5 };
  for (const v of Object.values(valores(longe, 45))) assert.ok(v >= 0 && v <= 1);
});
