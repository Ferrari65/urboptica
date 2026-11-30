import { fonte } from "./fonte";
import { describe, type Dados } from "./data";
import { avaliar, estabilidade, servicos, valores, type Acesso, type Lugar, type Pesos, type Servico } from "./score";

export interface Celula {
  h3: string;
  lng: number;
  lat: number;
  estacao: string;
  lugar: Lugar;
}

export interface Descoberta extends Celula {
  nota: number;
  confianca: number;
  valores: ReturnType<typeof valores>;
}

export interface Base {
  celulas: Celula[];
  porH3: Map<string, Celula>;
  /** minutos de transporte público entre hexágonos; null se a matriz não foi gerada */
  tempos: { indice: Map<string, number>; ids: string[]; bytes: Uint8Array } | null;
}

async function json<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  return res.ok && res.headers.get("content-type")?.includes("json") ? ((await res.json()) as T) : null;
}

export async function loadBase(data: Dados): Promise<Base> {
  const caminhada = await json<{ tipos: string[]; celulas: Record<string, Acesso[]> }>(fonte("caminhada.json"));
  if (!caminhada) throw new Error("Falta caminhada.json. Rode build_walk.py.");
  let tempos: Base["tempos"] = null;
  const meta = await json<{ celulas: string[] }>(fonte("tempos.json"));
  if (meta) {
    const bytes = new Uint8Array(await (await fetch(fonte("tempos.bin"))).arrayBuffer());
    const ids = meta.celulas;
    if (bytes.length === ids.length ** 2) tempos = { ids, bytes, indice: new Map(ids.map((c, i) => [c, i])) };
  }

  type P = Dados["cells"]["features"][number]["properties"];
  // contagem omitida (menos de 5) entra como 2; sem nenhuma das três, não há dado
  const soma = (p: P) => (p.roubo ?? p.furto ?? p.lesao) === null ? null : (p.roubo ?? 2) + (p.furto ?? 2) + (p.lesao ?? 2);
  const ordenados = data.cells.features.map((f) => soma(f.properties)).filter((v) => v !== null).sort((a, b) => a - b);

  // hexágonos com registros como aproximação de área habitada (ainda sem dado de população)
  const celulas = data.cells.features
    .filter((f) => f.properties.furto !== null || f.properties.roubo !== null)
    .map((f): Celula => {
      const ring = f.geometry.coordinates[0].slice(1);
      const lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
      const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
      const acesso = caminhada.celulas[f.properties.h3];
      // nada mapeado num raio de 2,5 km é falta de dado, não falta de serviço
      const mapeado = acesso?.slice(0, servicos.length).some(([m]) => m !== null);
      const total = soma(f.properties);
      return {
        h3: f.properties.h3,
        lng,
        lat,
        estacao: describe(data, lng, lat).near[0].station.properties.nome,
        lugar: {
          minutos: null,
          trilho: acesso ? acesso[servicos.length] : null,
          servicos: mapeado
            ? (Object.fromEntries(servicos.map((s) => [s, acesso[caminhada.tipos.indexOf(s)]])) as Record<Servico, Acesso>)
            : null,
          posicaoRegistros: total === null ? null : ordenados.findIndex((v) => v >= total) / ordenados.length,
        },
      };
    });
  return { celulas, porH3: new Map(celulas.map((c) => [c.h3, c])), tempos };
}

/** hexágono habitado mais próximo de um ponto */
export function celulaDe(base: Base, lng: number, lat: number): string {
  const d = (c: Celula) => (c.lng - lng) ** 2 + (c.lat - lat) ** 2;
  return base.celulas.reduce((a, b) => (d(b) < d(a) ? b : a)).h3;
}

/** minutos de transporte público; null se passa de 60 ou não há matriz */
export function minutosEntre(base: Base, de: string, para: string): number | null {
  const t = base.tempos;
  const i = t?.indice.get(de);
  const j = t?.indice.get(para);
  if (!t || i === undefined || j === undefined) return null;
  const v = t.bytes[i * t.ids.length + j];
  return v === 255 ? null : v;
}

export function descobrir(base: Base, pesos: Pesos, maximo: number, destinos: string[]): Descoberta[] {
  const result: Descoberta[] = [];
  for (const c of base.celulas) {
    let minutos: number | null = null;
    if (base.tempos && destinos.length) {
      // vale o pior dos destinos: todos precisam caber no tempo
      minutos = Math.max(...destinos.map((d) => minutosEntre(base, c.h3, d) ?? 255));
    }
    const lugar = { ...c.lugar, minutos };
    const a = avaliar(lugar, pesos, maximo);
    if (a) result.push({ ...c, ...a, lugar, valores: valores(lugar, maximo) });
  }
  return result.sort((a, b) => b.nota - a.nota || a.h3.localeCompare(b.h3));
}

/** uma sugestão por estação, para a lista não repetir o mesmo entorno */
export function sugestoes(todas: Descoberta[], quantas = 8): Descoberta[] {
  const vistas = new Set<string>();
  return todas.filter((d) => !vistas.has(d.estacao) && vistas.add(d.estacao)).slice(0, quantas);
}

/** em quantas variações de peso cada sugestão continua entre as 20 primeiras */
export function firmeza(todas: Descoberta[], escolhidas: Descoberta[], pesos: Pesos, maximo: number): Map<string, number> {
  const candidatas = todas.slice(0, 200);
  const fracao = estabilidade(candidatas.map((c) => c.lugar), pesos, maximo);
  const por = new Map(candidatas.map((c, i) => [c.h3, fracao[i]]));
  return new Map(escolhidas.map((e) => [e.h3, por.get(e.h3) ?? 0]));
}
