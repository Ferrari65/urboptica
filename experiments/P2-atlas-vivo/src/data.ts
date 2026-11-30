import type { Feature, FeatureCollection, Point, Polygon } from "geojson";

export const familias = {
  furto: "Furto",
  roubo: "Roubo",
  furto_veiculo: "Furto de veículo",
  lesao: "Lesão corporal dolosa",
} as const;
export type Familia = keyof typeof familias;

export type CellProps = { h3: string; baixa_precisao: boolean } & Record<Familia, number | null>;
export interface Linha { id: string; cor: string; min: number; max: number; de: string; ate: string }
export type StationProps = { nome: string; linhas: string };
export interface Meta { inicio: [number, number]; fim: [number, number]; quebras: Record<Familia, number[]>; gtfs: string }

export interface Dados {
  cells: FeatureCollection<Polygon, CellProps>;
  stations: FeatureCollection<Point, StationProps>;
  meta: Meta;
}

export interface Place {
  lng: number;
  lat: number;
  cell: CellProps | null;
  near: { station: Feature<Point, StationProps>; metros: number }[];
}

async function load<T>(name: string): Promise<T> {
  const res = await fetch(`/gen/${name}`);
  if (!res.ok) throw new Error(`Falta o arquivo ${name}. Rode build_data.py.`);
  return res.json() as Promise<T>;
}

export async function loadData(): Promise<Dados> {
  const [cells, stations, meta] = await Promise.all([
    load<Dados["cells"]>("ocorrencias.geojson"),
    load<Dados["stations"]>("estacoes.geojson"),
    load<Meta>("meta.json"),
  ]);
  return { cells, stations, meta };
}

function inRing(x: number, y: number, ring: number[][]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** distância em linha reta, aproximação equirretangular (suficiente na escala da cidade) */
function metros(lng: number, lat: number, [lng2, lat2]: number[]): number {
  const k = 111_320;
  return Math.hypot((lat2 - lat) * k, (lng2 - lng) * k * Math.cos((lat * Math.PI) / 180));
}

export function describe(data: Dados, lng: number, lat: number): Place {
  const cell = data.cells.features.find((f) => inRing(lng, lat, f.geometry.coordinates[0]))?.properties ?? null;
  const near = data.stations.features
    .map((station) => ({ station, metros: metros(lng, lat, station.geometry.coordinates) }))
    .sort((a, b) => a.metros - b.metros)
    .slice(0, 3);
  return { lng, lat, cell, near };
}

export const distancia = (m: number) =>
  m < 1000
    ? `${Math.round(m / 10) * 10} m`
    : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;

export const mes = ([ano, m]: [number, number]) => `${String(m).padStart(2, "0")}/${ano}`;
