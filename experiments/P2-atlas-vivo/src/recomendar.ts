import { describe, type Dados } from "./data";
import { nota, suficiente, valores, type Lugar, type Pesos } from "./score";

export interface Descoberta {
  h3: string;
  lng: number;
  lat: number;
  nota: number;
  lugar: Lugar;
  valores: ReturnType<typeof valores>;
  estacao: string;
}

export interface Base {
  celulas: { h3: string; lng: number; lat: number; estacao: string; lugar: Lugar }[];
  /** tempos pré-calculados; null enquanto a matriz não foi gerada */
  tempos: { indice: Map<string, number>; n: number; bytes: Uint8Array } | null;
}

async function json<T>(url: string): Promise<T | null> {
  const res = await fetch(url);
  return res.ok && res.headers.get("content-type")?.includes("json") ? ((await res.json()) as T) : null;
}

export async function loadBase(data: Dados): Promise<Base> {
  const servicos = await json<{ tipos: string[]; celulas: Record<string, number[]> }>("/gen/servicos.json");
  if (!servicos) throw new Error("Falta servicos.json. Rode build_services.py.");
  let tempos: Base["tempos"] = null;
  const meta = await json<{ celulas: string[] }>("/gen/tempos.json");
  if (meta) {
    const bytes = new Uint8Array(await (await fetch("/gen/tempos.bin")).arrayBuffer());
    const n = meta.celulas.length;
    if (bytes.length === n * n) tempos = { n, bytes, indice: new Map(meta.celulas.map((c, i) => [c, i])) };
  }

  // hexágonos com registros como aproximação de área habitada (sem dado de população ainda)
  const soma = (p: Dados["cells"]["features"][number]["properties"]) => (p.roubo ?? 2) + (p.furto ?? 2) + (p.lesao ?? 2);
  const ordenados = data.cells.features.map((f) => soma(f.properties)).sort((a, b) => a - b);
  const celulas = data.cells.features
    .filter((f) => f.properties.furto !== null || f.properties.roubo !== null)
    .map((f) => {
      const ring = f.geometry.coordinates[0].slice(1);
      const lng = ring.reduce((s, p) => s + p[0], 0) / ring.length;
      const lat = ring.reduce((s, p) => s + p[1], 0) / ring.length;
      const near = describe(data, lng, lat).near[0];
      const counts = servicos.celulas[f.properties.h3] ?? [];
      const porTipo = Object.fromEntries(servicos.tipos.map((t, i) => [t, counts[i] ?? 0]));
      return {
        h3: f.properties.h3, lng, lat, estacao: near.station.properties.nome,
        lugar: {
          minutos: null,
          metrosTrilho: near.metros,
          servicos: porTipo as Record<keyof typeof suficiente, number>,
          posicaoRegistros: ordenados.findIndex((v) => v >= soma(f.properties)) / ordenados.length,
        },
      };
    });
  return { celulas, tempos };
}

/** hexágono habitado mais próximo de um ponto */
export function celulaDe(base: Base, lng: number, lat: number): string {
  const d = (c: Base["celulas"][number]) => (c.lng - lng) ** 2 + (c.lat - lat) ** 2;
  return base.celulas.reduce((a, b) => (d(b) < d(a) ? b : a)).h3;
}

export function descobrir(base: Base, pesos: Pesos, maximo: number, trabalho: string | null): Descoberta[] {
  const t = base.tempos;
  const destino = t && trabalho ? t.indice.get(trabalho) : undefined;
  const result: Descoberta[] = [];
  for (const c of base.celulas) {
    let minutos: number | null = null;
    if (t && destino !== undefined) {
      const origem = t.indice.get(c.h3);
      minutos = origem === undefined ? 255 : t.bytes[origem * t.n + destino];
    }
    const lugar = { ...c.lugar, minutos };
    const n = nota(lugar, pesos, maximo);
    if (n !== null) result.push({ ...c, nota: n, lugar, valores: valores(lugar, maximo) });
  }
  // empate na nota: menor tempo até o trabalho, depois estação mais perto
  return result.sort((a, b) =>
    b.nota - a.nota || (a.lugar.minutos ?? 0) - (b.lugar.minutos ?? 0) || a.lugar.metrosTrilho - b.lugar.metrosTrilho);
}

/** uma sugestão por estação, para a lista não repetir o mesmo entorno */
export function sugestoes(todas: Descoberta[], quantas = 6): Descoberta[] {
  const vistas = new Set<string>();
  return todas.filter((d) => !vistas.has(d.estacao) && vistas.add(d.estacao)).slice(0, quantas);
}
