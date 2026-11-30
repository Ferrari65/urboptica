import type { FeatureCollection, Point } from "geojson";
import type { Categoria } from "./categorias";

export type Pois = FeatureCollection<Point, { tipo: Categoria; nome: string }>;
