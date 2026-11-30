import assert from "node:assert/strict";
import { test } from "node:test";
import { noPoligono, riscosNoPonto, type Suscetibilidade } from "../src/ambiente.ts";

// quadrado fictício com um buraco no meio
const externo = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
const buraco = [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]];
const area = (classe: string): Suscetibilidade["features"][number] => ({
  geometry: { type: "Polygon", coordinates: [externo, buraco] },
  properties: { tipo: "inundacao", classe, ano: 2019 },
});

test("respeita o buraco do polígono", () => {
  assert.equal(noPoligono(2, 2, [externo, buraco]), true);
  assert.equal(noPoligono(5, 5, [externo, buraco]), false);
});
test("vale a classe mais alta no ponto", () => {
  assert.deepEqual(riscosNoPonto({ features: [area("Média"), area("Alta"), area("Baixa")] }, 2, 2),
    [{ tipo: "inundacao", classe: "Alta", ano: 2019 }]);
});
test("fora de tudo não devolve classe", () => {
  assert.deepEqual(riscosNoPonto({ features: [area("Alta")] }, 20, 20), []);
});
