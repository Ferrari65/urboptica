import assert from "node:assert/strict";
import { test } from "node:test";
import { classificar } from "../src/confianca.ts";

test("exato tem raio pequeno; vizinho, maior; salto grande não tem raio confiável", () => {
  const a = classificar({ precisao: "exato", salto: 0 });
  const m = classificar({ precisao: "aproximado", salto: 8 });
  const b = classificar({ precisao: "aproximado", salto: 400 });
  assert.equal(a.nivel, "alta");
  assert.equal(m.nivel, "media");
  assert.ok(m.raio! > a.raio!);
  assert.equal(b.nivel, "baixa");
  assert.equal(b.raio, null);
});
test("nome de rua que não bate derruba a confiança mesmo com número exato", () => {
  assert.equal(classificar({ precisao: "exato", salto: 0, nomeParcial: true }).nivel, "baixa");
});
test("ponto escolhido no mapa é manual", () => assert.equal(classificar(null).nivel, "manual"));
