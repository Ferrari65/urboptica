// Avalia o mesmo código de busca usado na tela. Uso, na raiz:
// node --experimental-strip-types experiments/V05-geocodificacao/avaliar.ts
import { readFile } from "node:fs/promises";
import { criarBusca, type Ler } from "../P2-atlas-vivo/src/busca.ts";

const pasta = "experiments/P2-atlas-vivo/public/gen/enderecos/";
const cache = new Map<string, Promise<unknown>>();
const ler = ((caminho: string) => {
  if (!cache.has(caminho)) {
    cache.set(caminho, readFile(pasta + caminho, "utf8").then((s) => JSON.parse(s)).catch(() => null));
  }
  return cache.get(caminho)!;
}) as Ler;

const busca = criarBusca(ler);
const gold: { consulta: string; lat: number; lon: number }[] = JSON.parse(await readFile("data/derived/cnefe/gold.json", "utf8"));
const metros = (a: number, o: number, b: number, p: number) =>
  Math.hypot((a - b) * 111_320, (o - p) * 111_320 * Math.cos((a * Math.PI) / 180));

await busca.buscar("rua aquecimento 1");
const tempos: number[] = [];
const n = { total: gold.length, achou: 0, ate100: 0, melhorDeTres: 0, exato: 0, exatoErrado: 0, reversa: 0 };
for (const g of gold) {
  const t0 = performance.now();
  const r = await busca.buscar(g.consulta, 3);
  tempos.push(performance.now() - t0);
  if (r.length) {
    n.achou++;
    const d = r.map((x) => metros(g.lat, g.lon, x.lat, x.lng));
    if (d[0] <= 100) n.ate100++;
    if (Math.min(...d) <= 100) n.melhorDeTres++;
    if (r[0].precisao === "exato") {
      n.exato++;
      if (d[0] > 300) n.exatoErrado++;
    }
  }
  if (await busca.reversa(g.lon, g.lat)) n.reversa++;
}
tempos.sort((a, b) => a - b);
const pct = (v: number, base = n.total) => `${((v / base) * 100).toFixed(1)}%`;
console.log(JSON.stringify({
  ...n, achou_pct: pct(n.achou), primeiro_ate_100m: pct(n.ate100), entre_tres_ate_100m: pct(n.melhorDeTres),
  exato_errado_pct: pct(n.exatoErrado), p50_ms: Math.round(tempos[150]), p95_ms: Math.round(tempos[285]),
}));
