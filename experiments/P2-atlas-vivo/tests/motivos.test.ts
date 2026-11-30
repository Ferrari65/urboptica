import assert from "node:assert/strict";
import { test } from "node:test";
import { espalhar } from "../src/geo.ts";
import { motivos } from "../src/motivos.ts";
import { pesosIniciais, servicos, type Lugar } from "../src/score.ts";

const lugar: Lugar = {
  minutos: 18, trilho: [360, 1], posicaoRegistros: null,
  servicos: Object.fromEntries(servicos.map((s) => [s, [s === "escola" ? null : 144, 3]])) as Lugar["servicos"],
};

test("tempo vem primeiro e o que não tem dado não vira frase", () => {
  const frases = motivos(lugar, pesosIniciais, 20);
  assert.equal(frases[0], "18 min de transporte até seu destino");
  assert.equal(frases[1], "Metrô ou trem a 5 min a pé");
  assert.ok(!frases.some((f) => f.startsWith("Escola")));
  assert.ok(!frases.some((f) => f.startsWith("Academia")));
});
test("lugares próximos demais não se repetem", () => {
  const p = (lat: number) => ({ lng: -46.6, lat });
  assert.deepEqual(espalhar([p(-23.5), p(-23.501), p(-23.55)], 1500, 5), [p(-23.5), p(-23.55)]);
});
