import assert from "node:assert/strict";
import { test } from "node:test";
import { intensidade } from "../src/calor.regras.ts";
import { interpretar } from "../src/viagem.ts";

const lugares = ["MASP", "Liberdade"];

test("só aceita lugares da lista e conta o que ficou de fora", () => {
  const p = interpretar('{"lugares":["masp","Torre Eiffel"],"menos_furtos":true}', lugares)!;
  assert.deepEqual(p.lugares, ["MASP"]);
  assert.deepEqual(p.ignorados, ["Torre Eiffel"]);
  assert.equal(p.pesos.registros, 3);
  assert.equal(p.foraDeInundacao, false);
});
test("resposta que não é JSON não vira pedido", () => assert.equal(interpretar("claro! aqui vai", lugares), null));
test("calor: escala por linha, sem número não ganha cor", () => {
  assert.equal(intensidade(30, [10, 30, null]), 1);
  assert.equal(intensidade(10, [10, 30]), 0);
  assert.equal(intensidade(null, [1, 2]), null);
});
