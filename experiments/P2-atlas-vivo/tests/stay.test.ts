import assert from "node:assert/strict";
import { test } from "node:test";
import { classificar, estabilidadeStay, fronteira, pesosStay, type Candidata } from "../src/stay.ts";

const c = (nome: string, tempos: (number | null)[], extra: Partial<Candidata> = {}): Candidata => ({
  id: nome, nome, ponto: [0, 0], tempos, hoteis: 5, comida: 20, posicaoRegistros: 0.5, inundacao: false, ...extra,
});
const filtros = { foraDeInundacao: false, soComHospedagem: true, maximo: 60 };

test("quem chega mais rápido a todo o roteiro vem primeiro", () => {
  const r = classificar([c("longe", [50, 55]), c("perto", [10, 15])], pesosStay, filtros);
  assert.deepEqual(r.map((x) => x.id), ["perto", "longe"]);
  assert.equal(r[0].media, 12.5);
  assert.equal(r[0].pior, 15);
});
test("destino sem alcance penaliza e não vira zero minuto", () => {
  const r = classificar([c("falta", [5, null]), c("completa", [30, 30])], pesosStay, filtros);
  assert.equal(r[0].id, "completa");
  assert.equal(r[1].alcancados, 1);
});
test("as parcelas somam a nota", () => {
  const [r] = classificar([c("a", [20, 40])], pesosStay, filtros);
  assert.ok(Math.abs(Object.values(r.parcelas).reduce((a, b) => a + b, 0) - r.nota) < 1e-9);
});
test("sem dado de ocorrências o critério sai da média em vez de valer como bom", () => {
  const [r] = classificar([c("a", [20], { posicaoRegistros: null })], { ...pesosStay, registros: 3 }, filtros);
  assert.equal(r.parcelas.registros, undefined);
  assert.ok(r.confianca < 1);
});
test("filtros eliminam", () => {
  const lista = [c("alaga", [10], { inundacao: true }), c("sem-hotel", [10], { hoteis: 0 }), c("ok", [20])];
  assert.deepEqual(classificar(lista, pesosStay, { ...filtros, foraDeInundacao: true }).map((x) => x.id), ["ok"]);
});
test("sem roteiro não há tempo médio", () => assert.equal(classificar([c("a", [])], pesosStay, filtros)[0].media, null));
test("estabilidade vai de 0 a 1 e é reproduzível", () => {
  const lista = [c("a", [10]), c("b", [20]), c("d", [40])];
  const e = estabilidadeStay(lista, pesosStay, filtros, 1);
  assert.deepEqual(e, estabilidadeStay(lista, pesosStay, filtros, 1));
  assert.equal(e.get("a"), 1);
});
test("fronteira: só quem não perde nos dois eixos", () => {
  const p = [{ id: "a", x: 10, y: 1 }, { id: "b", x: 20, y: 5 }, { id: "c", x: 25, y: 3 }];
  assert.deepEqual([...fronteira(p)].sort(), ["a", "b"]);
});
