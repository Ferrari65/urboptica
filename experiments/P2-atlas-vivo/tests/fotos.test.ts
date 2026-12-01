import assert from "node:assert/strict";
import { test } from "node:test";
import { pontuar } from "../src/fotos.regras.ts";

test("foto de ato ou protesto nunca representa o bairro", () => {
  for (const t of ["Ato na Avenida Paulista", "Manifestação em São Paulo", "Protesto contra", "Police at rally"]) assert.equal(pontuar(t), null, t);
});
test("vista de rua vale mais que interior de estação", () => {
  assert.ok(pontuar("Praça da Liberdade, vista")! > pontuar("Plataforma da estação Paraíso")!);
});
test("retrato ou busto não vira capa, mesmo que o título cite uma avenida", () => {
  assert.equal(pontuar("Escritor na Avenida Paulista"), null);
  assert.equal(pontuar("Rua Vergueiro", "Busts in São Paulo busto"), null);
  assert.ok(pontuar("Foto 123", "Avenida Paulista")! < 2);
});
