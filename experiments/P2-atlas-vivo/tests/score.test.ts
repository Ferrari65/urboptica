import assert from "node:assert/strict";
import { test } from "node:test";
import { avaliar, decaimento, estabilidade, pesosIniciais, servicos, valores, type Lugar, type Pesos } from "../src/score.ts";

const lugar = (metros: number, quantos = 8): Lugar => ({
  minutos: 10, trilho: [metros, 1], posicaoRegistros: 0,
  servicos: Object.fromEntries(servicos.map((s) => [s, [metros, quantos]])) as Lugar["servicos"],
});
const zero = Object.fromEntries(Object.keys(pesosIniciais).map((k) => [k, 0])) as Pesos;
const nota = (l: Lugar, p: Pesos = pesosIniciais) => avaliar(l, p, 45)?.nota ?? null;

test("mais perto sempre vale mais, sem saturar em 100", () => {
  assert.ok(nota(lugar(100))! > nota(lugar(200))!);
  assert.ok(nota(lugar(0, 40))! < 100);
});
test("na meia-distância o valor é 0,5", () => assert.equal(decaimento(600, 600), 0.5));
test("acima do tempo máximo fica fora", () => assert.equal(avaliar({ ...lugar(100), minutos: 46 }, pesosIniciais, 45), null));
test("sem nenhum peso não há nota", () => assert.equal(avaliar(lugar(100), zero, 45), null));
test("dado ausente sai da média e reduz a confiança, sem virar zero", () => {
  const completo = avaliar(lugar(300), pesosIniciais, 45)!;
  const semServicos = avaliar({ ...lugar(300), servicos: null }, pesosIniciais, 45)!;
  assert.ok(semServicos.confianca < completo.confianca);
  assert.ok(semServicos.nota > 50);
});
test("sem destino, o tempo não conta nem reduz a confiança", () => {
  assert.equal(avaliar({ ...lugar(100), minutos: null }, pesosIniciais, 45)!.confianca, 1);
});
test("registros só contam quando pedidos", () => {
  const muitos = { ...lugar(100), posicaoRegistros: 1 };
  assert.equal(nota(muitos), nota(lugar(100)));
  assert.equal(nota(muitos, { ...zero, registros: 3 }), 0);
});
test("valores ficam entre 0 e 1", () => {
  for (const v of Object.values(valores(lugar(9000, 0), 45))) assert.ok(v >= 0 && v <= 1);
});
test("estabilidade: o dominante fica sempre no topo e o resultado se repete", () => {
  const lugares = [lugar(100), lugar(900), lugar(1500)];
  const a = estabilidade(lugares, pesosIniciais, 45, 1);
  assert.deepEqual(a, [1, 0, 0]);
  assert.deepEqual(a, estabilidade(lugares, pesosIniciais, 45, 1));
});
