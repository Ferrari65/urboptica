/** Dados e mapa compartilhados pelos três experimentos de direção visual. */
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import "maplibre-gl/dist/maplibre-gl.css";

maplibregl.setWorkerUrl(workerUrl);
export { maplibregl };

const json = <T,>(f: string) => fetch(`/gen/${f}`).then((r) => r.json() as Promise<T>);
type FC<P> = GeoJSON.FeatureCollection<GeoJSON.Geometry, P>;

export async function dados() {
  const [linhas, estacoes, distritos, seg] = await Promise.all([
    json<FC<{ linha: string; cor: string }>>("linhas.geojson"),
    json<FC<{ nome: string; linhas: string }>>("estacoes.geojson"),
    json<FC<{ id: string; nome: string; centro: [number, number]; anos: Record<string, number[]> }>>("distritos.geojson"),
    json<{ meses: [number, number][]; cidade: Record<string, { serie: (number | null)[] }> }>("seguranca.json"),
  ]);
  // uma estação por nome, com o número de linhas que passam
  const vistas = new Map<string, GeoJSON.Feature<GeoJSON.Point, { nome: string; n: number; cor: string }>>();
  for (const f of estacoes.features as GeoJSON.Feature<GeoJSON.Point, { nome: string; linhas: string }>[]) {
    const ls = JSON.parse(f.properties.linhas) as { cor: string }[];
    const atual = vistas.get(f.properties.nome);
    if (!atual) vistas.set(f.properties.nome, { ...f, properties: { nome: f.properties.nome, n: ls.length, cor: ls[0]?.cor ?? "#888" } });
    else atual.properties.n = Math.max(atual.properties.n, ls.length + 1);
  }
  for (const d of distritos.features) {
    const v = d.properties.anos["2025"];
    (d.properties as Record<string, unknown>).m2 = v ? v[1] : null;
  }
  return { linhas, estacoes: { type: "FeatureCollection" as const, features: [...vistas.values()] }, distritos, seg };
}

export function mapa(container: string, opcoes: Partial<maplibregl.MapOptions> = {}) {
  return new maplibregl.Map({
    container, style: "https://tiles.openfreemap.org/styles/positron", center: [-46.64, -23.57], zoom: 10.6,
    attributionControl: { compact: true }, ...opcoes,
  });
}

/** pinta o mapa-base inteiro: terra, água, vias e rótulos */
export function tingir(map: maplibregl.Map, c: { terra: string; agua: string; via: string; rotulo: string; halo: string; verde?: string }) {
  for (const l of map.getStyle().layers) {
    const id = l.id;
    if (l.type === "background") map.setPaintProperty(id, "background-color", c.terra);
    else if (l.type === "fill" && /water/.test(id)) map.setPaintProperty(id, "fill-color", c.agua);
    else if (l.type === "fill" && /park|landcover|wood|grass/.test(id)) map.setPaintProperty(id, "fill-color", c.verde ?? c.terra);
    else if (l.type === "fill") map.setPaintProperty(id, "fill-color", c.terra);
    else if (l.type === "line" && /road|highway|street|path|rail|bridge|tunnel/.test(id)) map.setPaintProperty(id, "line-color", c.via);
    else if (l.type === "line" && /water|river/.test(id)) map.setPaintProperty(id, "line-color", c.agua);
    else if (l.type === "symbol") {
      map.setPaintProperty(id, "text-color", c.rotulo);
      map.setPaintProperty(id, "text-halo-color", c.halo);
    }
  }
}

export const reais = (v: number) => `R$ ${v.toLocaleString("pt-BR")}`;
export const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
