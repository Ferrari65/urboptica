/** Geocodifica a amostra com o mesmo buscador do site, lendo o índice do disco. Rodar no protótipo. */
import { readFileSync, writeFileSync } from "node:fs";
import { criarBusca, type Ler } from "../src/busca.ts";

const ler = (async (caminho: string) => {
  try {
    return JSON.parse(readFileSync(`public/gen/enderecos/${caminho}`, "utf8"));
  } catch {
    return null;
  }
}) as Ler;
const busca = criarBusca(ler);
const amostra = JSON.parse(readFileSync(process.argv[2], "utf8")) as { rua: string; numero: number }[];
const saida = [];
for (const a of amostra) {
  const r = (await busca.buscar(`${a.rua} ${a.numero}`, 1))[0] ?? null;
  saida.push({ ...a, geo: r ? [r.lng, r.lat] : null, prec: r?.precisao ?? null, achado_rua: r?.rua ?? null, nivel: r?.nivel ?? null, numero_usado: r?.numeroUsado ?? null, salto: r?.salto ?? null, nome_parcial: !!r?.nomeParcial, ambiguo: !!r?.ambiguo });
}
writeFileSync(process.argv[3], JSON.stringify(saida));
console.log(saida.length, "geocodificados;", saida.filter((s) => !s.geo).length, "sem resultado");
