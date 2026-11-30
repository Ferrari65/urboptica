import { fonte } from "./fonte";
import { alcance, caminho, maisProximo, montar, trechos, METROS_POR_MINUTO } from "./caminhada";
import { listaCategorias, type Categoria } from "./categorias";
import { metros } from "./geo";
import type { Pois } from "./vizinhanca";

export interface Proximo {
  tipo: Categoria;
  nome: string;
  /** distância a pé pela rede; null se não há caminho mapeado até 2,5 km */
  metros: number;
  minutos: number;
  ponto: [number, number];
  trajeto: [number, number][];
  /** quantos do mesmo tipo a até 1200 m a pé */
  perto: number;
}

export interface Entorno {
  /** metros a pé pela rede até um ponto; null se além de 2 km ou sem rua junto */
  aPe: (ponto: [number, number]) => number | null;
  proximos: Proximo[];
  /** trechos alcançáveis em até 15 minutos, com o minuto de chegada */
  isocrona: GeoJSON.FeatureCollection<GeoJSON.LineString, { t: number }>;
}

const blocos = new Map<string, Promise<number[][]>>();
const bloco = (x: number, y: number) => {
  const chave = `${x}_${y}`;
  if (!blocos.has(chave)) {
    blocos.set(chave, fetch(fonte(`ruas/${chave}.json`))
      .then((r) => (r.ok && r.headers.get("content-type")?.includes("json") ? r.json() : [])));
  }
  return blocos.get(chave)!;
};

export async function entorno(pois: Pois, [lng, lat]: [number, number]): Promise<Entorno | null> {
  // blocos de 0,01 grau: dois para cada lado cobrem os 2 km de busca
  const x = Math.floor((lng * 1e5) / 1000);
  const y = Math.floor((lat * 1e5) / 1000);
  const faixa = [-2, -1, 0, 1, 2];
  const partes = await Promise.all(faixa.flatMap((i) => faixa.map((j) => bloco(x + i, y + j))));
  const rede = montar(partes.flat());
  const origem = maisProximo(rede, lng * 1e5, lat * 1e5);
  if (origem === null) return null;
  const a = alcance(rede, origem, 2000);

  const proximos = listaCategorias.flatMap((tipo): Proximo[] => {
    const candidatos = pois.features
      .filter((f) => f.properties.tipo === tipo)
      .map((f) => ({ f, reta: metros([lng, lat], f.geometry.coordinates) }))
      .filter((c) => c.reta <= 1800)
      .sort((p, q) => p.reta - q.reta)
      .slice(0, 40);
    let perto = 0;
    let melhor: { d: number; no: number; f: (typeof candidatos)[number]["f"] } | null = null;
    for (const { f } of candidatos) {
      const [px, py] = f.geometry.coordinates;
      const no = maisProximo(rede, px * 1e5, py * 1e5, 150);
      if (no === null || a.metros[no] === Infinity) continue;
      if (a.metros[no] <= 1200) perto++;
      if (!melhor || a.metros[no] < melhor.d) melhor = { d: a.metros[no], no, f };
    }
    if (!melhor) return [];
    return [{
      tipo,
      nome: melhor.f.properties.nome,
      metros: melhor.d,
      minutos: Math.max(1, Math.round(melhor.d / METROS_POR_MINUTO)),
      ponto: melhor.f.geometry.coordinates as [number, number],
      trajeto: caminho(rede, a, melhor.no),
      perto,
    }];
  });

  const curta = alcance(rede, origem, 15 * METROS_POR_MINUTO);
  return {
    aPe: ([px, py]) => {
      const no = maisProximo(rede, px * 1e5, py * 1e5, 150);
      return no === null || a.metros[no] === Infinity ? null : a.metros[no];
    },
    proximos: proximos.sort((p, q) => p.metros - q.metros),
    isocrona: {
      type: "FeatureCollection",
      features: trechos(rede, curta).map(({ t, linha }) => ({
        type: "Feature", properties: { t }, geometry: { type: "LineString", coordinates: linha },
      })),
    },
  };
}
