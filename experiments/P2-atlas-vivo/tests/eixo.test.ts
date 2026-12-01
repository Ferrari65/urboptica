import assert from "node:assert/strict";
import { test } from "node:test";
import { curto, marcas } from "../src/eixo.ts";

test("marcas começam em zero, são redondas e cobrem o máximo", () => {
  assert.deepEqual(marcas(8600), [0, 2500, 5000, 7500, 10000]);
  assert.deepEqual(marcas(84), [0, 25, 50, 75, 100]);
  for (const m of [1, 7, 99, 100, 12345]) assert.ok(marcas(m).at(-1)! >= m, String(m));
});
test("sem dado não quebra o eixo", () => assert.deepEqual(marcas(0), [0, 1]));
test("rótulo curto", () => assert.equal(curto(4852), "4,9 mil"));
