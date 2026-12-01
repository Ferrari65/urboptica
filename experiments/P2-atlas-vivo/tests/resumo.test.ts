import assert from "node:assert/strict";
import { test } from "node:test";
import { doLink, paraLink } from "../src/guardar.ts";
import { resumir, type Entrada } from "../src/resumo.ts";

const base: Entrada = {
  mercado: 4, farmacia: null, estacao: { nome: "Exemplo", metros: 302 }, destinos: [], riscos: [],
  seguranca: null, venda: null,
};
const de = (id: string, e: Entrada) => resumir(e).filter((i) => i.id === id);

test("fora do polígono nunca vira 'sem risco'", () => {
  const [agua] = de("agua", base);
  assert.equal(agua.tom, "neutro");
  assert.match(agua.detalhe, /não garante/);
  assert.equal(de("agua", { ...base, riscos: null })[0].tom, "semdado");
});
test("sem registro é 'sem dado', não serviço ausente", () => {
  const farmacia = de("farmacia", base)[0];
  assert.equal(farmacia.tom, "semdado");
  assert.match(farmacia.detalhe, /Pode existir/);
});
test("segurança sem área não é segurança boa", () => assert.equal(de("ocorrencias", base)[0].tom, "semdado"));
test("alta pede atenção e queda não é chamada de segura", () => {
  const com = (variacao: number) => de("ocorrencias", { ...base, seguranca: { area: "1º DP", atual: 100, variacao } })[0];
  assert.equal(com(12).tom, "atencao");
  assert.equal(com(-12).tom, "neutro");
});
test("link vai e volta, e recusa ponto fora da região", () => {
  const s = { nome: "Rua Exemplo, 10", lat: -23.55, lng: -46.64 };
  assert.deepEqual(doLink(new URL(paraLink("http://x/", s)).hash), s);
  assert.equal(doLink("#lat=0&lng=0"), null);
});
test("o ✓ segue o limite que a pessoa escolheu", () => {
  assert.equal(de("mercado", { ...base, limite: 5 })[0].tom, "bom");
  assert.equal(de("mercado", { ...base, mercado: 8, limite: 5 })[0].tom, "atencao");
});
test("sem a rede de ruas, não afirma que o serviço falta", () => {
  const [mercado] = de("mercado", { ...base, mercado: null, semRuas: true });
  assert.equal(mercado.tom, "semdado");
  assert.doesNotMatch(mercado.frase, /Nenhum/);
});
test("tempo muito curto não vira zero minuto", () => {
  const [d] = de("destino0", { ...base, destinos: [{ nome: "Trabalho", minutos: 0 }] });
  assert.equal(d.curto, "menos de 5 min");
});
test("sem área de delegacia, usa a contagem em volta e diz o método", () => {
  const [o] = de("ocorrencias", { ...base, celula: { furto: 98, roubo: 44 } });
  assert.equal(o.frase, "142 furtos e roubos registrados em volta, em 12 meses");
  assert.match(o.detalhe, /0,7 km²/);
  assert.equal(de("ocorrencias", { ...base, celula: { furto: 98, roubo: null } })[0].tom, "semdado");
});
test("posição incerta nunca afirma dentro ou fora de inundação", () => {
  assert.equal(de("agua", { ...base, posicaoIncerta: true })[0].tom, "semdado");
  assert.equal(de("agua", { ...base, bordaInundacao: true })[0].curto, "na borda");
});
