import assert from "node:assert/strict";
import { test } from "node:test";
import { indexar, interpretar, localizar, marcarAmbiguos, procurarRuas, type Numero, type Rua } from "../src/busca.ts";

// ruas fictícias, só para o teste
const ruas: Rua[] = [
  ["RUA DOUTOR EXEMPLO DA SILVA", "CENTRO", "01000000", 1, 900, -2355000, -4664000],
  ["AVENIDA EXEMPLO", "NORTE", "02000000", 10, 4000, -2350000, -4663000],
  ["TRAVESSA MODELO", "SUL", "04000000", 1, 40, -2360000, -4665000],
];
const indice = indexar(ruas);
const numeros: Numero[] = [[100, -2355100, -4664100, 1], [101, -2355110, -4664110, 1], [200, -2355200, -4664200, 6]];

test("separa nome, número e CEP", () => {
  assert.deepEqual(interpretar("R. Dr. Exemplo da Silva, 100"), { palavras: ["RUA", "DOUTOR", "EXEMPLO", "SILVA"], numero: 100, cep: null });
  assert.equal(interpretar("01000-000").cep, "01000000");
  assert.equal(interpretar("rua 25 de marco").numero, null);
});
test("acha com abreviação, acento e prefixo", () => {
  assert.equal(procurarRuas(indice, interpretar("r dr exemp").palavras, null)[0], 0);
  assert.equal(procurarRuas(indice, interpretar("Avenída Exemplo").palavras, null)[0], 1);
});
test("tolera um erro de digitação quando não há acerto direto", () => {
  assert.deepEqual(procurarRuas(indice, interpretar("travessa modleo").palavras, null), []);
  assert.deepEqual(procurarRuas(indice, interpretar("travessa modelu").palavras, null), [2]);
});
test("número existente é exato", () => {
  assert.equal(localizar(ruas[0], numeros, 100).precisao, "exato");
});
test("número ausente usa o vizinho do mesmo lado e avisa", () => {
  const r = localizar(ruas[0], numeros, 103);
  assert.equal(r.precisao, "aproximado");
  assert.equal(r.lat, -23.5511);
});
test("coordenada de localidade ou setor nunca é exata", () => {
  assert.equal(localizar(ruas[0], numeros, 200).precisao, "aproximado");
});
test("só o tipo de via não devolve nada", () => {
  assert.deepEqual(procurarRuas(indice, ["RUA"], null), []);
});
test("homônimas distantes com o mesmo número não são exatas", () => {
  const um = localizar(ruas[0], numeros, 100);
  const outra = { ...um, lat: um.lat + 0.05 };
  assert.deepEqual(marcarAmbiguos([um, outra]).map((r) => [r.precisao, r.ambiguo]), [["aproximado", true], ["aproximado", true]]);
  assert.equal(marcarAmbiguos([um])[0].precisao, "exato");
});
test("entre dois vizinhos próximos, interpola pela numeração", () => {
  const ns: Numero[] = [[100, -2355000, -4664000, 1], [200, -2355100, -4664000, 1]];
  const r = localizar(ruas[0], ns, 150);
  assert.equal(r.precisao, "aproximado");
  assert.equal(r.lat, -23.5505);
  assert.equal(r.salto, 50);
});
test("vizinhos longe um do outro não são interpolados", () => {
  const ns: Numero[] = [[100, -2355000, -4664000, 1], [9000, -2380000, -4664000, 1]];
  assert.equal(localizar(ruas[0], ns, 150).lat, -23.55);
});
