import assert from "node:assert/strict";
import { test } from "node:test";
import { dentroDoRaio, type Local } from "../src/raio.ts";

const centro: [number, number] = [-46.64, -23.55];
const a = (m: number, nome: string): Local => ["mercado", -46.64, -23.55 + m / 111_320, nome];

test("só o que está no raio, do mais perto ao mais longe", () => {
  const r = dentroDoRaio([a(900, "c"), a(100, "a"), a(400, "b")], centro, 500);
  assert.deepEqual(r.map((x) => x.local[3]), ["a", "b"]);
});
