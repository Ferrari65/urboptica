import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { chaveEstacao, chaves } from "../src/horarios.regras.ts";

test("nome oficial e nome do GTFS dão a mesma chave", () => {
  assert.equal(chaveEstacao("Jardim São Paulo – Ayrton Senna"), chaveEstacao("Jardim São Paulo-ayrton Senna"));
  assert.equal(chaveEstacao("Vergueiro – Sebrae"), "vergueiro");
});

test("todas as estações das Linhas 1, 2, 3 e 15 do GTFS acham horário oficial", () => {
  const oficial = new Set(readFileSync("src/horarios_metro.csv", "utf8").trim().split(/\r?\n/).slice(1)
    .flatMap((l) => { const [linha, est] = l.split(";"); return chaves(est).map((c) => `${linha}|${c}`); }));
  const linhas: Record<string, string> = { "METRÔ L1": "1", "METRÔ L2": "2", "METRÔ L3": "3", "METRÔ 15": "15" };
  const est = JSON.parse(readFileSync("public/gen/estacoes.geojson", "utf8")) as { features: { properties: { nome: string; linhas: string } }[] };
  const faltam = new Set<string>();
  for (const f of est.features) {
    for (const l of JSON.parse(f.properties.linhas) as { id: string }[]) {
      if (linhas[l.id] && !chaves(f.properties.nome).some((c) => oficial.has(`${linhas[l.id]}|${c}`))) faltam.add(`${l.id} ${f.properties.nome}`);
    }
  }
  assert.deepEqual([...faltam].sort(), []);
});
