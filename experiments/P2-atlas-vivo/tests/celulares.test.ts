import assert from "node:assert/strict";
import { test } from "node:test";
import { porAno, type Celulares } from "../src/celulares.ts";

const dados: Celulares = {
  meses: [[2024, 12], [2025, 1], [2025, 2]],
  cidade: { roubo: [10, 20, 30], furto: [5, 5, 5] },
  areas: { a: { roubo: [1, 2, 1], furto: [0, 0, 0] } },
};

test("soma por ano", () => {
  assert.deepEqual(porAno(dados, null), [{ ano: 2024, roubo: 10, furto: 5 }, { ano: 2025, roubo: 50, furto: 10 }]);
});
test("contagem pequena é omitida e zero continua zero", () => {
  assert.deepEqual(porAno(dados, "a")![1], { ano: 2025, roubo: null, furto: 0 });
});
test("área sem dado não vira zero", () => assert.equal(porAno(dados, "x"), null));
