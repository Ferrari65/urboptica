import assert from "node:assert/strict";
import { test } from "node:test";
import { circulo, metros } from "../src/geo.ts";

test("um grau de latitude tem cerca de 111 km", () => {
  assert.ok(Math.abs(metros([-46.6, -23.5], [-46.6, -22.5]) - 111_320) < 1);
});
test("todo ponto do círculo está no raio pedido", () => {
  const centro = [-46.64, -23.55];
  for (const p of circulo(centro, 800)) assert.ok(Math.abs(metros(centro, p) - 800) < 2);
});
