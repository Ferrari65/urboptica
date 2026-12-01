/**
 * Ícones em perspectiva para delegacias, metrô, ônibus e restaurantes. São desenhados uma vez
 * em canvas (um prisma com face de cima, frente e lado) e usados como símbolos do mapa.
 */
import * as maplibregl from "maplibre-gl";
import { fonte } from "./fonte";

export const pontos3d = {
  delegacia: { nome: "Delegacias e polícia", cor: "#2f63a8", zoom: 10 },
  metro: { nome: "Estações de metrô e trem", cor: "#0d0d0d", zoom: 13 },
  onibus: { nome: "Pontos de ônibus", cor: "#c98a00", zoom: 13 },
  restaurante: { nome: "Restaurantes", cor: "#3f8a50", zoom: 13 },
} as const;
export type Tipo3d = keyof typeof pontos3d;
export const tipos3d = Object.keys(pontos3d) as Tipo3d[];

const escurecer = (hex: string, f: number) =>
  `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f)).join(",")})`;

/** desenho de cada tipo sobre a face da frente, num quadrado de 26 × 26 */
const simbolo: Record<Tipo3d, (g: CanvasRenderingContext2D) => void> = {
  delegacia: (g) => {
    g.beginPath();
    g.moveTo(13, 3); g.lineTo(22, 6); g.lineTo(21, 15); g.quadraticCurveTo(18, 21, 13, 23); g.quadraticCurveTo(8, 21, 5, 15); g.lineTo(4, 6);
    g.closePath(); g.fill();
    g.fillStyle = pontos3d.delegacia.cor;
    g.fillRect(11, 8, 4, 10); g.fillRect(8, 11, 10, 4);
  },
  metro: (g) => {
    g.beginPath(); g.roundRect(5, 3, 16, 17, 6); g.fill();
    g.fillStyle = pontos3d.metro.cor;
    g.fillRect(7, 7, 12, 5);
    g.beginPath(); g.arc(9, 16, 1.7, 0, 7); g.arc(17, 16, 1.7, 0, 7); g.fill();
    g.strokeStyle = "#fff"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(9, 20); g.lineTo(6, 24); g.moveTo(17, 20); g.lineTo(20, 24); g.stroke();
  },
  onibus: (g) => {
    g.beginPath(); g.roundRect(4, 4, 18, 16, 3); g.fill();
    g.fillStyle = pontos3d.onibus.cor;
    g.fillRect(6, 7, 6, 6); g.fillRect(14, 7, 6, 6);
    g.fillStyle = "#1f2937";
    g.beginPath(); g.arc(8.5, 21, 2.3, 0, 7); g.arc(17.5, 21, 2.3, 0, 7); g.fill();
  },
  restaurante: (g) => {
    g.fillRect(7, 3, 2, 8); g.fillRect(10, 3, 2, 8); g.fillRect(7, 10, 5, 3); g.fillRect(8.5, 12, 2.5, 11);
    g.beginPath(); g.ellipse(18, 8, 3.2, 6, 0, 0, 7); g.fill(); g.fillRect(16.8, 12, 2.5, 11);
  },
};

function sprite(tipo: Tipo3d): ImageData {
  const c = document.createElement("canvas");
  c.width = 80;
  c.height = 96;
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  const { cor } = pontos3d[tipo];
  const face = (pts: number[][], tinta: string) => {
    g.fillStyle = tinta;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.fill();
    g.strokeStyle = "#0d0d0d";
    g.lineWidth = 1.6;
    g.lineJoin = "miter";
    g.stroke();
  };
  // sombra dura, deslocada, como impressão
  g.fillStyle = "rgba(13,13,13,.28)";
  g.fillRect(8, 40, 30, 4);
  face([[3, 12], [29, 12], [29, 42], [3, 42]], cor); // frente
  face([[3, 12], [11, 4], [37, 4], [29, 12]], "#f6f7f5"); // topo
  face([[29, 12], [37, 4], [37, 34], [29, 42]], escurecer(cor === "#0d0d0d" ? "#555555" : cor, 0.55)); // lado
  g.save();
  g.translate(3, 14);
  g.fillStyle = "#fff";
  simbolo[tipo](g);
  g.restore();
  return g.getImageData(0, 0, c.width, c.height);
}

type Feicoes = GeoJSON.FeatureCollection<GeoJSON.Point, { nome: string }>;
const colecao = (itens: [string, number, number][]): Feicoes => ({
  type: "FeatureCollection",
  features: itens.map(([nome, lng, lat]) => ({ type: "Feature", geometry: { type: "Point", coordinates: [lng, lat] }, properties: { nome } })),
});

let locais: Promise<[string, number, number, string][]> | null = null;
const json = <T,>(f: string) => fetch(fonte(f)).then((r) => r.json() as Promise<T>);

async function carregar(tipo: Tipo3d): Promise<Feicoes> {
  if (tipo === "delegacia") return colecao(await json<[string, number, number][]>("policia.json"));
  if (tipo === "metro") {
    const e = await json<GeoJSON.FeatureCollection<GeoJSON.Point, { nome: string }>>("estacoes.geojson");
    return colecao(e.features.map((f) => [f.properties.nome, f.geometry.coordinates[0], f.geometry.coordinates[1]]));
  }
  locais ??= json<[string, number, number, string][]>("locais.json");
  return colecao((await locais).filter((l) => l[0] === tipo).map((l) => [l[3] || pontos3d[tipo].nome, l[1], l[2]]));
}

/** liga e desliga as camadas; os dados só são baixados na primeira vez que se ligam */
export function aplicar3d(map: maplibregl.Map, ligadas: Set<Tipo3d>, tematico: boolean, criadas: Set<Tipo3d>, aoApontar: (nome: string, tipo: Tipo3d, onde: maplibregl.LngLat | null) => void) {
  for (const tipo of tipos3d) {
    const id = `p3d-${tipo}`;
    const ligada = ligadas.has(tipo);
    if (ligada && !criadas.has(tipo)) {
      criadas.add(tipo);
      map.addImage(id, sprite(tipo), { pixelRatio: 2 });
      // muitos pontos juntos viram um só com a contagem
      const agrupa = tipo !== "metro";
      map.addSource(id, { type: "geojson", data: { type: "FeatureCollection", features: [] }, cluster: agrupa, clusterRadius: tipo === "delegacia" ? 46 : 55, clusterMaxZoom: tipo === "delegacia" ? 12 : 15 });
      const minzoom = pontos3d[tipo].zoom;
      map.addLayer({
        id, type: "symbol", source: id, minzoom,
        layout: {
          "icon-image": id, "icon-anchor": "bottom", "icon-allow-overlap": !agrupa,
          "icon-size": ["interpolate", ["linear"], ["zoom"], 10, 0.42, 13, 0.7, 16, 1.1],
          "text-field": agrupa ? ["coalesce", ["to-string", ["get", "point_count"]], ""] : "",
          "text-font": ["Noto Sans Bold"], "text-size": 12, "text-offset": [0, 0.2], "text-anchor": "top", "text-optional": true,
        },
        paint: { "text-color": "#ffffff", "text-halo-color": "#0b1220", "text-halo-width": 2 },
      });
      map.on("mousemove", id, (e) => {
        const p = e.features![0].properties as { nome?: string; point_count?: number };
        aoApontar(p.point_count ? `${p.point_count} juntos: aproxime para ver` : String(p.nome), tipo, e.lngLat);
      });
      map.on("mouseleave", id, () => aoApontar("", tipo, null));
      void carregar(tipo).then((d) => (map.getSource(id) as maplibregl.GeoJSONSource | undefined)?.setData(d)).catch(() => criadas.delete(tipo));
    }
    if (map.getLayer(id)) {
      map.setLayoutProperty(id, "visibility", ligada ? "visible" : "none");
      // com um tema de dados, os pontos viram contexto e não disputam com as cores
      map.setPaintProperty(id, "icon-opacity", tematico ? 0.4 : 1);
    }
  }
}
