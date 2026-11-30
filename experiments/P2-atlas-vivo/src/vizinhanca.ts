import type { FeatureCollection, Point } from "geojson";
import { listaCategorias, type Categoria } from "./categorias";
import { metros } from "./geo";

export type Pois = FeatureCollection<Point, { tipo: Categoria; nome: string }>;

export interface Proximo {
  tipo: Categoria;
  nome: string;
  metros: number;
  ponto: [number, number];
  /** quantos do mesmo tipo a até 800 m */
  ate800: number;
}

/** o mais próximo de cada tipo, em linha reta, até 2 km */
export function vizinhanca(pois: Pois, centro: [number, number]): Proximo[] {
  return listaCategorias.flatMap((tipo) => {
    let melhor: Omit<Proximo, "ate800"> | null = null;
    let ate800 = 0;
    for (const f of pois.features) {
      if (f.properties.tipo !== tipo) continue;
      const d = metros(centro, f.geometry.coordinates);
      if (d <= 800) ate800++;
      if (d <= 2000 && (!melhor || d < melhor.metros)) {
        melhor = { tipo, nome: f.properties.nome, metros: d, ponto: f.geometry.coordinates as [number, number] };
      }
    }
    return melhor ? [{ ...melhor, ate800 }] : [];
  });
}
