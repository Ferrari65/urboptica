import assert from "node:assert/strict";
import { test } from "node:test";
import { cortes, serieSomada, taxa, totalizar, variacao, type Seguranca } from "../src/seguranca.ts";

// dados fictícios: 24 meses
const meses = Array.from({ length: 24 }, (_, i) => [2025 + Math.floor(i / 12), (i % 12) + 1] as [number, number]);
const comum = { serie: meses.map((_, i) => (i < 12 ? 10 : 5)), atual: 60, anterior: 120 };
const sensivel = { serie: null, atual: null, anterior: 8 };
const dados: Seguranca = {
  meses,
  categorias: { furto: { nome: "Furto", sensivel: false }, estupro: { nome: "Estupro", sensivel: true } },
  cidade: {},
  areas: { A: { furto: comum, estupro: sensivel } },
  semPoligono: { circunscricoes: 0, registros_pct: 0 },
};

test("soma o período e o mesmo período do ano anterior", () => {
  assert.deepEqual(totalizar(dados, "A", ["furto"], { fim: 23, tamanho: 12 }), { atual: 60, anterior: 120, fora: [] });
});
test("sem um ano antes, não há comparação", () => {
  assert.equal(totalizar(dados, "A", ["furto"], { fim: 11, tamanho: 6 }).anterior, null);
});
test("categoria omitida fica de fora e é avisada, sem virar zero", () => {
  assert.deepEqual(totalizar(dados, "A", ["furto", "estupro"], { fim: 23, tamanho: 12 }).fora, ["estupro"]);
});
test("base pequena não gera percentual", () => {
  assert.equal(variacao(5, 8), null);
  assert.equal(variacao(60, 120), -50);
});
test("taxa só com moradores suficientes", () => {
  assert.equal(taxa(50, 5_000), null);
  assert.equal(taxa(50, 100_000), 50);
});
test("série sem dado é nula, não zero", () => {
  assert.equal(serieSomada(dados, "A", ["estupro"])[0], null);
  assert.equal(serieSomada(dados, "A", ["furto"])[0], 10);
});
test("cortes são crescentes mesmo com valores repetidos", () => {
  assert.deepEqual(cortes([0, 0, 0, 0, 0]), [0, 1, 2, 3]);
});
