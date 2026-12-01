import { aplicar3d, pontos3d, type Tipo3d } from "./mapa3d";
import type { MapaStay } from "./Hospedar";
import { fonte, parado as reduced } from "./fonte";
import { fundoClaro, inundacao, rampa } from "./cores";
import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import { categorias, listaCategorias, marcador, type Categoria } from "./categorias";
import type { Dados, Familia, Linha, Place } from "./data";
import type { Entorno } from "./entorno";
import { nomeDa } from "./linhas";
import { type CamadasRisco } from "./PainelAmbiente";
import { circulo, metros } from "./geo";
import { tiposRaio, type NoRaio } from "./raio";
import { themes, type Theme, type ThemeId } from "./themes";
import type { Pois } from "./vizinhanca";

maplibregl.setWorkerUrl(globalThis.__urbo?.worker ?? workerUrl);

interface MapProps {
  data: Dados;
  theme: ThemeId;
  familia: Familia | null;
  trilhos: boolean;
  pois: Pois | null;
  visiveis: Set<Categoria>;
  places: Place[];
  destinos: [number, number][];
  /** nota por hexágono e limites das 5 classes; null fora do modo de descoberta */
  notas: { valores: Map<string, number>; cortes: number[] } | null;
  /** minutos de transporte público por hexágono a partir do lugar aberto */
  alcance: Map<string, number> | null;
  entorno: Entorno | null;
  /** minuto atual da animação das isócronas */
  minuto: number;
  padding: maplibregl.PaddingOptions;
  /** áreas de delegacia coloridas pela medida escolhida; null fora do modo segurança */
  seguranca: { valores: Map<string, number>; cortes: number[]; cores: string[]; selecionadas: string[] } | null;
  onArea: (id: string) => void;
  /** raio em linha reta em volta do lugar aberto */
  raio: { centro: [number, number]; metros: number; locais: NoRaio[] } | null;
  foco: NoRaio | null;
  aPe: ((ponto: [number, number]) => number | null) | null;
  opacidade: number;
  ambiente: { camadas: CamadasRisco; ano: string; cortes: number[] } | null;
  onSubprefeitura: (id: string) => void;
  imoveis: { valores: { id: string; v: number; rotulo: string; centro: [number, number] }[]; cortes: number[]; selecionados: string[] } | null;
  onDistrito: (id: string) => void;
  /** há um tema de dados: trilhos e estações recuam para o fundo */
  tematico: boolean;
  /** destaque em movimento nas linhas (modo Mobilidade) */
  fluxo: boolean;
  /** melhores áreas no modo Onde morar */
  sugestoes: { h3: string; lng: number; lat: number; nota: number; nome: string; motivos: string[] }[] | null;
  destaque: string | null;
  onDestaque: (h3: string | null) => void;
  onMover: (tipo: "lugar" | "destino", indice: number, lng: number, lat: number) => void;
  /** regiões, roteiro e hospedagens do modo Hospedar */
  stay: MapaStay | null;
  /** pontos em perspectiva ligados pela pessoa */
  pontos: Set<Tipo3d>;
  /** muda para voltar à visão inicial */
  restaurar: number;
  onPick: (lng: number, lat: number) => void;
}

const vazio: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] };
const RAIL = ["hab-rail-glow", "hab-rail-casco", "hab-rail", "hab-rail-name", "hab-pin", "hab-pin-name"];
type Expr = maplibregl.ExpressionSpecification;

function paintBase(map: maplibregl.Map, t: Theme) {
  for (const layer of map.getStyle().layers) {
    const { id, type } = layer;
    if (id.startsWith("hab-") || id.startsWith("poi-")) continue;
    const set = (prop: keyof maplibregl.AllPaintProperties, value: string) => map.setPaintProperty(id, prop, value);
    if (type === "background") set("background-color", t.land);
    else if (type === "fill") {
      set("fill-color", id.includes("water") ? t.water : /park|wood/.test(id) ? t.green : id === "building" ? t.building : t.land);
      if (id === "building") set("fill-outline-color", t.roadCase);
    } else if (type === "line") {
      set("line-color", id.includes("water") ? t.water : /casing|railway|boundary/.test(id) ? t.roadCase : t.road);
    } else if (type === "symbol") {
      set("text-color", t.label);
      set("text-halo-color", t.halo);
    }
  }
}

const passo = (campo: string, cores: string[], cortes: number[]) =>
  ["step", ["get", campo], cores[0], ...cortes.flatMap((c, i) => [c, cores[i + 1]])] as unknown as Expr;

function dica(titulo: string, detalhe: string): HTMLElement {
  const box = document.createElement("div");
  box.append(Object.assign(document.createElement("b"), { textContent: titulo }),
    Object.assign(document.createElement("span"), { textContent: detalhe }));
  return box;
}

export function MapView(props: MapProps) {
  const { data, theme, familia, trilhos, pois, visiveis, places, destinos, notas, alcance, entorno, minuto, seguranca, raio, foco, opacidade, restaurar, ambiente, imoveis, tematico, fluxo, sugestoes, destaque, stay, pontos } = props;
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const latest = useRef(props);
  latest.current = props;
  const [ready, setReady] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!, style: "https://tiles.openfreemap.org/styles/positron",
      center: [-46.64, -23.56], zoom: 9.6, minZoom: 9, maxPitch: 70, attributionControl: false, canvasContextAttributes: { preserveDrawingBuffer: true },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-left");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
    map.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-left");
    map.on("error", (e) => setErro(e.error?.message ?? "Falha no mapa"));
    map.on("load", () => {
      const first = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
      const stations = {
        ...data.stations,
        features: data.stations.features.map((f) => ({
          ...f, properties: { ...f.properties, cor: (JSON.parse(f.properties.linhas) as Linha[])[0].cor },
        })),
      };
      for (const id of ["hab-score", "hab-alcance", "hab-iso", "hab-rotas", "hab-lines"]) {
        map.addSource(id, { type: "geojson", data: vazio });
      }
      map.addSource("hab-cells", { type: "geojson", data: data.cells });
      const hachura = (cor: string, halo: string) => {
        const c = document.createElement("canvas");
        c.width = c.height = 24;
        const g = c.getContext("2d")!;
        for (const [traco, largura] of [[halo, 6], [cor, 3]] as const) {
          g.strokeStyle = traco;
          g.lineWidth = largura;
          g.beginPath();
          for (const d of [-24, 0, 24]) {
            g.moveTo(d, 24);
            g.lineTo(d + 24, 0);
          }
          g.stroke();
        }
        return g.getImageData(0, 0, 24, 24);
      };
      map.addImage("hachura-cinza", hachura("#66736f", "rgba(255,255,255,.85)"), { pixelRatio: 2 });
      map.addImage("hachura-alerta", hachura("#b8480a", "rgba(255,255,255,.9)"), { pixelRatio: 2 });
      map.addSource("hab-dist", { type: "geojson", data: vazio, promoteId: "id" });
      map.addSource("hab-rotulos", { type: "geojson", data: vazio });
      // imagem e relevo entram por baixo de tudo que é do HABITAT; só são pedidos quando usados
      map.addSource("hab-imagem", { type: "raster", tileSize: 256, maxzoom: 19,
        tiles: ["https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"],
        attribution: "Imagem: Esri, Maxar, Earthstar Geographics" });
      map.addSource("hab-dem", { type: "raster-dem", tileSize: 256, maxzoom: 14, encoding: "terrarium",
        tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"],
        attribution: "Relevo: Mapzen Terrain Tiles" });
      map.addLayer({ id: "hab-imagem", type: "raster", source: "hab-imagem", layout: { visibility: "none" },
        paint: { "raster-saturation": -0.15, "raster-brightness-max": 0.92, "raster-fade-duration": 300 } }, first);
      for (const id of ["hab-sub", "hab-susc", "hab-setores"]) map.addSource(id, { type: "geojson", data: vazio });
      map.addSource("hab-stations", { type: "geojson", data: stations });
      map.addSource("hab-city", { type: "geojson", data: fonte("municipio.geojson") });
      map.addSource("hab-dp", { type: "geojson", data: fonte("delegacias.geojson"), promoteId: "id" });
      map.addSource("hab-circulo", { type: "geojson", data: vazio });
      map.addSource("hab-incerteza", { type: "geojson", data: vazio });
      map.addSource("hab-locais", { type: "geojson", data: vazio });
      void fetch(fonte("linhas.geojson"))
        .then((r) => r.json() as Promise<GeoJSON.FeatureCollection<GeoJSON.LineString, { linha: string }>>)
        .then((l) => (map.getSource("hab-lines") as maplibregl.GeoJSONSource | undefined)?.setData({
          ...l, features: l.features.map((f) => ({ ...f, properties: { ...f.properties!, rotulo: nomeDa(f.properties.linha) } })),
        }));

      map.addLayer({ id: "hab-3d", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13.5,
        paint: { "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-opacity": 0.85 } }, first);
      map.addLayer({ id: "hab-fill", type: "fill", source: "hab-cells", paint: { "fill-opacity": 0.55 } }, first);
      map.addLayer({ id: "hab-alcance", type: "fill", source: "hab-alcance", paint: { "fill-opacity": 0.55 } }, first);
      map.addLayer({ id: "hab-dp", type: "fill", source: "hab-dp", layout: { visibility: "none" },
        paint: { "fill-opacity": 0.7, "fill-color": "#334", "fill-color-transition": { duration: 600 } } }, first);
      map.addLayer({ id: "hab-dp-borda", type: "line", source: "hab-dp", layout: { visibility: "none" },
        paint: { "line-color": "#0b1220", "line-width": 1.2, "line-opacity": 0.9 } });
      map.addLayer({ id: "hab-sub", type: "fill", source: "hab-sub", paint: { "fill-opacity": 0.8 } }, first);
      map.addLayer({ id: "hab-sub-borda", type: "line", source: "hab-sub", paint: { "line-color": "#ffffff", "line-width": 0.8, "line-opacity": 0.6 } });
      map.addLayer({ id: "hab-susc", type: "fill", source: "hab-susc", paint: { "fill-opacity": 0.6,
        "fill-color": ["match", ["get", "tipo"], "enxurrada", "#00e0c6", "corrida", "#ff9d5c",
          ["match", ["get", "classe"], "Alta", "#2a1a5e", "Média", "#2f7fc1", "#7fd0e0"]] } }, first);
      map.addLayer({ id: "hab-setores-area", type: "fill", source: "hab-setores", paint: { "fill-pattern": "hachura-alerta" } });
      map.addLayer({ id: "hab-setores", type: "line", source: "hab-setores", paint: { "line-color": "#8a3500", "line-width": 2.5, "line-dasharray": [2, 1] } });
      map.addLayer({ id: "hab-dist", type: "fill", source: "hab-dist", layout: { visibility: "none" },
        paint: { "fill-opacity": 0.85, "fill-color-transition": { duration: 700 } } }, first);
      map.addLayer({ id: "hab-dist-sem", type: "fill", source: "hab-dist", layout: { visibility: "none" }, paint: { "fill-pattern": "hachura-cinza" } }, first);
      map.addLayer({ id: "hab-dist-borda", type: "line", source: "hab-dist", layout: { visibility: "none" }, paint: { "line-color": "#0b1220", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.8, 13, 2] } });
      map.addLayer({ id: "hab-sel", type: "line", source: "hab-dist", filter: ["in", ["get", "id"], ["literal", []]],
        paint: { "line-color": "#ffd166", "line-width": 3 } });
      map.addLayer({ id: "hab-city", type: "line", source: "hab-city", paint: { "line-width": 1.4, "line-opacity": 0.6 } });
      map.addLayer({ id: "hab-score", type: "fill-extrusion", source: "hab-score",
        paint: { "fill-extrusion-opacity": 0.7, "fill-extrusion-height-transition": { duration: 900 } } });
      map.addLayer({ id: "hab-rail-glow", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "cor"], "line-width": ["interpolate", ["linear"], ["zoom"], 9, 8, 15, 20], "line-blur": 8, "line-opacity": 0.55 } });
      map.addLayer({ id: "hab-rail-casco", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": "#eef0ec", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 5, 15, 13] } });
      map.addLayer({ id: "hab-rail", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "cor"], "line-width": ["interpolate", ["linear"], ["zoom"], 9, 2.6, 15, 7] } });
      map.addLayer({ id: "hab-fluxo", type: "line", source: "hab-lines", layout: { visibility: "none" },
        paint: { "line-color": "#ffffff", "line-width": 2, "line-dasharray": [0, 4, 3], "line-opacity": 0.85 } });
      map.addLayer({ id: "hab-rail-name", type: "symbol", source: "hab-lines", minzoom: 10,
        layout: { "symbol-placement": "line", "symbol-spacing": 260, "text-field": ["get", "rotulo"], "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 10, 10.5, 15, 14], "text-offset": [0, -1] },
        paint: { "text-halo-width": 2.4 } });
      // rede de caminhada que acende minuto a minuto
      map.addLayer({ id: "hab-iso-glow", type: "line", source: "hab-iso", layout: { "line-cap": "round" },
        paint: { "line-width": 9, "line-blur": 7, "line-opacity": 0.6 } });
      map.addLayer({ id: "hab-iso", type: "line", source: "hab-iso", layout: { "line-cap": "round" }, paint: { "line-width": 2.6 } });
      map.addLayer({ id: "hab-rotas-borda", type: "line", source: "hab-rotas", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-width": 8, "line-color": "#ffffff" } });
      map.addLayer({ id: "hab-rotas", type: "line", source: "hab-rotas", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-width": 4.5, "line-color": ["get", "cor"] } });
      map.addLayer({ id: "hab-pin", type: "circle", source: "hab-stations",
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 2.2, 15, 8], "circle-color": "#ffffff",
          "circle-stroke-color": ["get", "cor"], "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 9, 1.4, 15, 4.5] } });
      map.addLayer({ id: "hab-pin-name", type: "symbol", source: "hab-stations", minzoom: 12,
        layout: { "text-field": ["get", "nome"], "text-font": ["Noto Sans Bold"], "text-size": 11.5, "text-anchor": "top", "text-offset": [0, 0.8] },
        paint: { "text-halo-width": 1.8 } });

      map.addLayer({ id: "hab-incerteza-fundo", type: "fill", source: "hab-incerteza", paint: { "fill-pattern": "hachura-cinza", "fill-opacity": 0.55 } });
      map.addLayer({ id: "hab-incerteza", type: "line", source: "hab-incerteza", paint: { "line-color": "#0d0d0d", "line-width": 1.5, "line-dasharray": [1, 1.5] } });
      map.addLayer({ id: "hab-circulo-fundo", type: "fill", source: "hab-circulo", paint: { "fill-color": "#ff4f00", "fill-opacity": 0.05 } });
      map.addLayer({ id: "hab-circulo", type: "line", source: "hab-circulo", paint: { "line-color": "#0d0d0d", "line-width": 2, "line-dasharray": [3, 2] } });
      map.addLayer({ id: "hab-locais", type: "circle", source: "hab-locais",
        paint: { "circle-color": ["get", "cor"], "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 3, 16, 7],
          "circle-stroke-color": "#061022", "circle-stroke-width": 1.5 } });
      map.on("mouseenter", "hab-locais", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "hab-locais", () => (map.getCanvas().style.cursor = ""));
      map.on("click", "hab-locais", (ev) => {
        const p = ev.features![0].properties;
        abrirLocal(map, JSON.parse(p.dado) as NoRaio);
      });
      map.addLayer({ id: "hab-rotulo", type: "symbol", source: "hab-rotulos",
        layout: { "text-field": ["step", ["zoom"], ["get", "valor"], 11.6, ["concat", ["get", "nome"], "\n", ["get", "valor"]]],
          "text-font": ["Noto Sans Bold"], "text-size": 11, "text-padding": 4 },
        paint: { "text-color": "#ffffff", "text-halo-color": "#060b16", "text-halo-width": 1.6 } });
      map.addLayer({ id: "hab-dp-sem", type: "fill", source: "hab-dp", layout: { visibility: "none" }, paint: { "fill-pattern": "hachura-cinza" } }, first);
      const rotulo = { "text-font": ["Noto Sans Bold"], "text-size": 12, "text-padding": 6, "text-field": "" } as const;
      const tinta = { "text-color": "#101c1a", "text-halo-color": "#ffffff", "text-halo-width": 2 } as const;
      map.addLayer({ id: "hab-dp-valor", type: "symbol", source: "hab-dp", layout: { ...rotulo, visibility: "none" } as never, paint: tinta });
      map.addLayer({ id: "hab-sub-valor", type: "symbol", source: "hab-sub", layout: { ...rotulo, visibility: "none" } as never, paint: tinta });
      for (const [fonteArea, camada] of [["hab-dist", "hab-dist"], ["hab-dp", "hab-dp"], ["hab-sub", "hab-sub"]]) {
        map.addLayer({ id: `${camada}-sobre`, type: "line", source: fonteArea, filter: ["==", ["get", "id"], ""],
          paint: { "line-color": "#101c1a", "line-width": 3.5 } });
        map.on("mousemove", camada, (e) => map.setFilter(`${camada}-sobre`, ["==", ["get", "id"], e.features![0].properties.id]));
        map.on("mouseleave", camada, () => map.setFilter(`${camada}-sobre`, ["==", ["get", "id"], ""]));
      }
      const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: "dica" });
      const mostrar = (layer: string, texto: (p: Record<string, unknown>) => [string, string]) => {
        map.on("mousemove", layer, (e) => popup.setLngLat(e.lngLat).setDOMContent(dica(...texto(e.features![0].properties))).addTo(map));
        map.on("mouseleave", layer, () => popup.remove());
      };
      mostrar("hab-score", (p) => [`${p.nota} de 100`, "o quanto esta área combina com o que você pediu. Clique para abrir."]);
      mostrar("hab-alcance", (p) => [`${p.t} min`, "de transporte público até aqui"]);
      mostrar("hab-rail", (p) => [String(p.rotulo), "trajeto de metrô ou trem"]);
      mostrar("hab-pin", (p) => [String(p.nome), "estação. Clique para ver o entorno."]);
      mostrar("hab-susc", (p) => [`Suscetibilidade: ${p.tipo === "inundacao" ? `inundação ${String(p.classe).toLowerCase()}` : p.tipo}`, `Serviço Geológico do Brasil, ${p.ano}. Não é previsão.`]);
      mostrar("hab-setores", (p) => ["Setor de risco mapeado", [p.tipologia, p.grau, p.local].filter(Boolean).join(", ")]);
      mostrar("hab-sub", (p) => [String(p.nome), "subprefeitura. Clique para ver o histórico."]);
      mostrar("hab-dp", (p) => [String(p.nome), "área de uma delegacia. Clique para ver os números."]);
      setReady(true);
    });
    map.on("click", (e) => {
      const atingidos = map.queryRenderedFeatures(e.point);
      if (atingidos.some((f) => f.layer.id.startsWith("poi-") || f.layer.id === "hab-locais")) return;
      const distrito = atingidos.find((f) => f.layer.id === "hab-dist");
      if (distrito) {
        latest.current.onDistrito(String(distrito.properties.id));
        return;
      }
      const sub = atingidos.find((f) => f.layer.id === "hab-sub");
      if (sub) {
        latest.current.onSubprefeitura(String(sub.properties.id));
        return;
      }
      const area = atingidos.find((f) => f.layer.id === "hab-dp");
      if (area) {
        latest.current.onArea(String(area.properties.id));
        return;
      }
      const pin = map.getLayer("hab-pin") && map.queryRenderedFeatures(e.point, { layers: ["hab-pin"] })[0];
      const at = pin ? (pin.geometry as GeoJSON.Point).coordinates : [e.lngLat.lng, e.lngLat.lat];
      latest.current.onPick(at[0], at[1]);
    });
    return () => {
      setReady(false);
      map.remove();
    };
  }, [data]);

  function abrirLocal(map: maplibregl.Map, n: NoRaio) {
    const [tipo, lng, lat, nome, horario] = n.local;
    const pe = latest.current.aPe?.([lng, lat]) ?? null;
    const detalhe = [
      tiposRaio[tipo][0],
      `${Math.round(n.metros)} m em linha reta`,
      pe === null ? "caminho a pé não calculado (além de 2 km ou sem rua mapeada)" : `${Math.round(pe)} m pela rua, cerca de ${Math.max(1, Math.round(pe / 72))} min a pé`,
      horario ? `horário no OpenStreetMap: ${horario}` : "",
    ].filter(Boolean).join(", ");
    new maplibregl.Popup({ className: "dica", offset: 10 }).setLngLat([lng, lat]).setDOMContent(dica(nome || "Sem nome no mapa", detalhe)).addTo(map);
  }

  // segurança por área de delegacia
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const visivel = seguranca ? "visible" : "none";
    map.setLayoutProperty("hab-dp", "visibility", visivel);
    map.setLayoutProperty("hab-dp-borda", "visibility", visivel);
    map.setLayoutProperty("hab-dp-sem", "visibility", visivel);
    map.setLayoutProperty("hab-dp-valor", "visibility", visivel);
    if (!seguranca) return;
    const pares = [...seguranca.valores].flatMap(([id, v]) => {
      let i = 0;
      while (i < seguranca.cortes.length && v >= seguranca.cortes[i]) i++;
      return [id, seguranca.cores[i]];
    });
    map.setPaintProperty("hab-dp", "fill-color", (pares.length ? ["match", ["get", "id"], ...pares, "#3a4256"] : "#3a4256") as unknown as Expr);
    const sel = ["in", ["get", "id"], ["literal", seguranca.selecionadas]];
    map.setPaintProperty("hab-dp-borda", "line-width", ["case", sel, 4, 1.2] as unknown as Expr);
    const comValor = [...seguranca.valores.entries()];
    const curto = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : Math.round(v).toLocaleString("pt-BR"));
    if (comValor.length) {
      map.setLayoutProperty("hab-dp-valor", "text-field", ["match", ["get", "id"], ...comValor.flatMap(([id, v]) => [id, curto(v)]), ""] as unknown as Expr);
    }
    map.setFilter("hab-dp-sem", ["!", ["in", ["get", "id"], ["literal", comValor.map(([id]) => id)]]]);
    map.setPaintProperty("hab-dp-borda", "line-opacity", ["case", sel, 1, 0.5] as unknown as Expr);
  }, [ready, seguranca]);

  // raio: abre suavemente e os locais aparecem conforme são alcançados
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const anel = map.getSource("hab-circulo") as maplibregl.GeoJSONSource;
    const pontos = map.getSource("hab-locais") as maplibregl.GeoJSONSource;
    if (!raio) {
      anel.setData(vazio);
      pontos.setData(vazio);
      return;
    }
    const desenhar = (r: number) => {
      anel.setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [circulo(raio.centro, r)] } });
      pontos.setData({ type: "FeatureCollection", features: raio.locais.filter((n) => n.metros <= r).map((n) => ({
        type: "Feature", properties: { cor: tiposRaio[n.local[0]][1], dado: JSON.stringify(n) },
        geometry: { type: "Point", coordinates: [n.local[1], n.local[2]] },
      })) });
    };
    let frame = 0;
    let inicio = 0;
    let anterior = 0;
    const passo = (agora: number) => {
      inicio ||= agora;
      const t = Math.min(1, (agora - inicio) / 900);
      // redesenha no máximo 20 vezes por segundo
      if (t === 1 || agora - anterior > 50) {
        anterior = agora;
        desenhar(raio.metros * (1 - (1 - t) ** 3));
      }
      if (t < 1) frame = requestAnimationFrame(passo);
    };
    if (reduced()) desenhar(raio.metros);
    else frame = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(frame);
  }, [ready, raio]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !foco) return;
    map.easeTo({ center: [foco.local[1], foco.local[2]], zoom: Math.max(map.getZoom(), 15), duration: reduced() ? 0 : 700 });
    abrirLocal(map, foco);
  }, [ready, foco]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setPaintProperty("hab-score", "fill-extrusion-opacity", 0.7 * opacidade);
    map.setPaintProperty("hab-dp", "fill-opacity", 0.66 * opacidade);
    map.setPaintProperty("hab-dist", "fill-opacity", 0.72 * opacidade);
    map.setPaintProperty("hab-fill", "fill-opacity", 0.6 * opacidade);
    map.setPaintProperty("hab-alcance", "fill-opacity", 0.6 * opacidade);
  }, [ready, opacidade]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !restaurar) return;
    map.flyTo({ center: [-46.64, -23.57], zoom: 10.8, pitch: themes[latest.current.theme].pitch, bearing: -14, padding: 0, duration: reduced() ? 0 : 1500 });
  }, [ready, restaurar]);

  // meio ambiente: os arquivos só são baixados quando o modo é aberto
  const carregado = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (ambiente && !carregado.current) {
      carregado.current = true;
      for (const [camada, arquivo] of [["hab-sub", "subprefeituras"], ["hab-susc", "suscetibilidade"], ["hab-setores", "setores_risco"]]) {
        (map.getSource(camada) as maplibregl.GeoJSONSource).setData(fonte(`${arquivo}.geojson`));
      }
    }
    const ver = (id: string, v: boolean | undefined) => map.setLayoutProperty(id, "visibility", v ? "visible" : "none");
    ver("hab-sub", ambiente?.camadas.historico);
    ver("hab-sub-borda", ambiente?.camadas.historico);
    ver("hab-sub-valor", ambiente?.camadas.historico);
    if (ambiente) map.setLayoutProperty("hab-sub-valor", "text-field", ["to-string", ["coalesce", ["get", ambiente.ano, ["get", "anos"]], 0]] as unknown as Expr);
    ver("hab-setores", ambiente?.camadas.setores);
    ver("hab-setores-area", ambiente?.camadas.setores);
    const tipos = ambiente ? (["inundacao", "enxurrada", "corrida"] as const).filter((k) => ambiente.camadas[k]) : [];
    ver("hab-susc", tipos.length > 0);
    map.setFilter("hab-susc", ["in", ["get", "tipo"], ["literal", tipos]]);
    if (ambiente) {
      map.setPaintProperty("hab-sub", "fill-color",
        ["step", ["coalesce", ["get", ambiente.ano, ["get", "anos"]], 0], rampa(theme)[0],
          ...ambiente.cortes.flatMap((c, i) => [c, rampa(theme)[i + 1]])] as unknown as Expr);
    }
  }, [ready, ambiente, theme]);

  // preços por distrito; o desenho dos limites só é baixado quando o modo é aberto
  const distritos = useRef(false);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    if (imoveis && !distritos.current) {
      distritos.current = true;
      (map.getSource("hab-dist") as maplibregl.GeoJSONSource).setData(fonte("distritos.geojson"));
    }
    for (const id of ["hab-dist", "hab-dist-sem", "hab-dist-borda"]) map.setLayoutProperty(id, "visibility", imoveis ? "visible" : "none");
    const rotulos = map.getSource("hab-rotulos") as maplibregl.GeoJSONSource;
    if (!imoveis) {
      rotulos.setData(vazio);
      map.setFilter("hab-sel", ["in", ["get", "id"], ["literal", []]]);
      return;
    }
    const cores = rampa(theme);
    const pares = imoveis.valores.flatMap(({ id, v }) => {
      let i = 0;
      while (i < imoveis.cortes.length && v >= imoveis.cortes[i]) i++;
      return [id, cores[i]];
    });
    const ids = imoveis.valores.map((x) => x.id);
    if (pares.length) map.setPaintProperty("hab-dist", "fill-color", ["match", ["get", "id"], ...pares, "rgba(0,0,0,0)"] as unknown as Expr);
    map.setFilter("hab-dist-sem", ["!", ["in", ["get", "id"], ["literal", ids]]]);
    map.setFilter("hab-sel", ["in", ["get", "id"], ["literal", imoveis.selecionados]]);
    rotulos.setData({ type: "FeatureCollection", features: imoveis.valores.map((x) => ({
      type: "Feature", properties: { nome: x.id === "" ? "" : x.rotulo.split("|")[0], valor: x.rotulo.split("|")[1] },
      geometry: { type: "Point", coordinates: x.centro },
    })) });
  }, [ready, imoveis, theme]);

  // ao entrar num tema, a cor se espalha e o contorno escolhido pulsa
  const temaAberto = imoveis ? "hab-dist" : seguranca ? "hab-dp" : null;
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !temaAberto || reduced()) return;
    map.setPaintProperty(temaAberto, "fill-opacity-transition", { duration: 0 });
    map.setPaintProperty(temaAberto, "fill-opacity", 0);
    const t = setTimeout(() => {
      map.setPaintProperty(temaAberto, "fill-opacity-transition", { duration: 1100 });
      map.setPaintProperty(temaAberto, "fill-opacity", temaAberto === "hab-dp" ? 0.66 : 0.72);
    }, 120);
    return () => clearTimeout(t);
  }, [ready, temaAberto]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !imoveis?.selecionados.length || reduced()) return;
    let frame = 0;
    const pulsar = (agora: number) => {
      map.setPaintProperty("hab-sel", "line-width", 3 + 2 * Math.sin(agora / 260));
      frame = requestAnimationFrame(pulsar);
    };
    frame = requestAnimationFrame(pulsar);
    return () => cancelAnimationFrame(frame);
  }, [ready, imoveis?.selecionados.length]);

  // traço que corre sobre as linhas: só destaque, não representa trens
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setLayoutProperty("hab-fluxo", "visibility", fluxo ? "visible" : "none");
    if (!fluxo || reduced()) return;
    const passos: number[][] = [[0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5], [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5]];
    let i = 0;
    const t = setInterval(() => map.setPaintProperty("hab-fluxo", "line-dasharray", passos[(i = (i + 1) % passos.length)]), 90);
    return () => clearInterval(t);
  }, [ready, fluxo]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const claro = fundoClaro(theme);
    map.setPaintProperty("hab-dist-borda", "line-color", claro ? "#ffffff" : "#0c1117");
    map.setPaintProperty("hab-sel", "line-color", claro ? "#c2410c" : "#ffd166");
    map.setPaintProperty("hab-rotulo", "text-color", claro ? "#14211f" : "#ffffff");
    map.setPaintProperty("hab-rotulo", "text-halo-color", claro ? "#ffffff" : "#0c1117");
  }, [ready, theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const c = inundacao(theme);
    map.setPaintProperty("hab-susc", "fill-color", ["case", ["==", ["get", "tipo"], "enxurrada"], "#00a38f", ["==", ["get", "tipo"], "corrida"], "#c2620e",
      ["match", ["get", "classe"], "Alta", c.Alta, "Média", c["Média"], c.Baixa]] as unknown as Expr);
  }, [ready, theme, ambiente]);

  // com um tema de dados, trilhos viram contexto
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setPaintProperty("hab-rail", "line-color", (tematico ? "#8b93a3" : ["get", "cor"]) as unknown as Expr);
    map.setPaintProperty("hab-rail", "line-opacity", tematico ? 0.45 : 1);
    map.setPaintProperty("hab-rail-glow", "line-opacity", tematico || latest.current.theme === "claro" ? 0 : 0.35);
    map.setLayerZoomRange("hab-pin", tematico ? 13 : 11, 24);
    map.setLayerZoomRange("hab-rail-name", tematico ? 13 : 10, 24);
  }, [ready, tematico, theme]);

  const criadas3d = useRef(new Set<Tipo3d>());
  const dica3d = useRef<maplibregl.Popup | null>(null);
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    dica3d.current ??= new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 34, className: "dica" });
    // no modo Hospedar só ficam delegacias e estações: o resto disputa com as regiões
    const ligados = stay ? new Set([...pontos].filter((t) => t === "delegacia" || t === "metro")) : pontos;
    aplicar3d(map, ligados, tematico || !!stay, criadas3d.current, (nome, tipo, onde) => {
      if (!onde) return void dica3d.current!.remove();
      const el = document.createElement("div");
      el.append(Object.assign(document.createElement("b"), { textContent: nome }), Object.assign(document.createElement("span"), { textContent: pontos3d[tipo].nome }));
      dica3d.current!.setLngLat(onde).setDOMContent(el).addTo(map);
    });
    // os símbolos antigos de estação dariam em dobro
  }, [ready, pontos, tematico, !!stay]);

  // hospedagem: regiões numeradas, lugares do roteiro e hospedagens da região escolhida
  const regioesStay = useRef(new Map<string, HTMLElement>());
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !stay) return;
    const marca = (classe: string, texto: string, descricao: string, ponto: [number, number], aoEscolher?: () => void) => {
      const element = document.createElement(aoEscolher ? "button" : "div");
      element.className = classe;
      element.textContent = texto;
      element.title = descricao;
      element.setAttribute("aria-label", descricao);
      if (aoEscolher) {
        element.addEventListener("click", (e) => {
          e.stopPropagation();
          aoEscolher();
        });
      }
      return { element, m: new maplibregl.Marker({ element }).setLngLat(ponto).addTo(map) };
    };
    map.setLayoutProperty("hab-pin-name", "visibility", "none");
    const todos = [
      ...stay.hoteis.map((x) => marca("m-hotel", "", `${x.tipo}: ${x.nome}`, x.ponto)),
      ...stay.paradas.map((p) => marca("m-parada", p.nome, `Roteiro: ${p.nome}`, p.ponto)),
      ...stay.regioes.map((r) => {
        const feito = marca("m-regiao", `${r.ordem}  ${r.id}${r.media === null ? "" : `, ${Math.round(r.media)} min`}`,
          `${r.ordem}ª opção: estação ${r.id}`, r.ponto, () => latest.current.stay?.onRegiao(r.id));
        regioesStay.current.set(r.id, feito.element);
        return feito;
      }),
    ];
    return () => {
      regioesStay.current.clear();
      if (map.getLayer("hab-pin-name")) map.setLayoutProperty("hab-pin-name", "visibility", "visible");
      todos.forEach((x) => x.m.remove());
    };
  }, [ready, stay]);
  useEffect(() => {
    for (const [id, el] of regioesStay.current) el.classList.toggle("ativo", id === stay?.foco);
  }, [stay]);
  // enquadra quando muda o conjunto, não a cada apontada
  const quadroStay = stay ? [...stay.regioes.map((r) => r.id), ...stay.paradas.map((p) => p.nome)].sort().join() : "";
  useEffect(() => {
    const map = mapRef.current;
    const atual = latest.current.stay;
    if (!ready || !map || !atual) return;
    const limites = new maplibregl.LngLatBounds();
    [...atual.regioes.map((r) => r.ponto), ...atual.paradas.map((p) => p.ponto)].forEach((p) => limites.extend(p));
    if (limites.isEmpty()) return;
    const largo = window.innerWidth > 860;
    map.fitBounds(limites, { padding: largo ? { left: 640, right: 90, top: 70, bottom: 70 } : { left: 40, right: 40, top: 130, bottom: Math.round(window.innerHeight * 0.55) },
      pitch: 0, bearing: 0, maxZoom: 14, duration: reduced() ? 0 : 1100 });
  }, [ready, quadroStay]);

  // poucas áreas, numeradas, com o motivo à vista ao apontar
  const alfinetes = useRef(new Map<string, HTMLElement>());
  const assinatura = sugestoes?.map((s) => s.h3).join() ?? "";
  useEffect(() => {
    const map = mapRef.current;
    const lista = latest.current.sugestoes;
    if (!ready || !map || !lista?.length) return;
    const criados = lista.map((s, i) => {
      const element = document.createElement("div");
      element.className = "sugestao";
      element.style.setProperty("--atraso", `${i * 90}ms`);
      const botao = document.createElement("button");
      botao.type = "button";
      botao.setAttribute("aria-label", `${i + 1}º: perto de ${s.nome}, nota ${Math.round(s.nota)} de 100`);
      botao.textContent = String(i + 1);
      const cartao = document.createElement("div");
      cartao.className = "cartao";
      cartao.append(Object.assign(document.createElement("b"), { textContent: `Perto de ${s.nome}` }),
        Object.assign(document.createElement("small"), { textContent: `combina ${Math.round(s.nota)} de 100` }));
      for (const motivo of s.motivos) cartao.append(Object.assign(document.createElement("span"), { textContent: motivo }));
      element.append(botao, cartao);
      element.addEventListener("click", (e) => {
        e.stopPropagation();
        latest.current.onPick(s.lng, s.lat);
      });
      for (const evento of ["mouseenter", "focusin"]) element.addEventListener(evento, () => latest.current.onDestaque(s.h3));
      for (const evento of ["mouseleave", "focusout"]) element.addEventListener(evento, () => latest.current.onDestaque(null));
      alfinetes.current.set(s.h3, element);
      return new maplibregl.Marker({ element, anchor: "bottom" }).setLngLat([s.lng, s.lat]).addTo(map);
    });
    const limites = new maplibregl.LngLatBounds();
    lista.forEach((s) => limites.extend([s.lng, s.lat]));
    const largo = window.innerWidth > 860;
    map.fitBounds(limites, {
      padding: largo ? { left: 220, right: 120, top: 250, bottom: 270 } : { left: 40, right: 60, top: 200, bottom: 220 },
      pitch: 0, bearing: 0, maxZoom: 13.5, duration: reduced() ? 0 : 1200,
    });
    return () => {
      alfinetes.current.clear();
      criados.forEach((c) => c.remove());
    };
  }, [ready, assinatura]);

  useEffect(() => {
    for (const [h3, element] of alfinetes.current) element.classList.toggle("ativo", h3 === destaque);
  }, [destaque, assinatura]);

  // aparência
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const t = themes[theme];
    const escuro = theme === "pulso" || !!t.imagem;
    paintBase(map, t);
    // na imagem, o desenho do mapa some e ficam só os nomes
    for (const layer of map.getStyle().layers) {
      if (layer.id.startsWith("hab-") || layer.id.startsWith("poi-") || layer.type === "symbol") continue;
      map.setLayoutProperty(layer.id, "visibility", t.imagem ? "none" : "visible");
    }
    map.setLayoutProperty("hab-imagem", "visibility", t.imagem ? "visible" : "none");
    map.setTerrain(t.relevo ? { source: "hab-dem", exaggeration: t.relevo } : null);
    map.setPaintProperty("hab-3d", "fill-extrusion-color", t.building);
    // sobre a imagem os prédios ficam translúcidos para os telhados aparecerem
    map.setPaintProperty("hab-3d", "fill-extrusion-opacity", t.imagem ? 0.5 : 0.85);
    map.setLayoutProperty("hab-3d", "visibility", t.pitch ? "visible" : "none");
    map.setPaintProperty("hab-city", "line-color", t.limit);
    map.setPaintProperty("hab-rail-glow", "line-opacity", escuro ? 0.35 : 0);
    map.setPaintProperty("hab-rail-casco", "line-color", t.land);
    map.setPaintProperty("hab-rail-casco", "line-opacity", escuro ? 0 : 1);
    // estação como anel: tinta no papel, cor da linha no escuro
    map.setPaintProperty("hab-pin", "circle-stroke-color", (escuro ? ["get", "cor"] : "#0d0d0d") as unknown as Expr);
    for (const id of ["hab-rail-name", "hab-pin-name"]) {
      map.setPaintProperty(id, "text-color", escuro ? "#eaf4ff" : "#0d0d0d");
      map.setPaintProperty(id, "text-halo-color", escuro ? "#060b16" : "#eef0ec");
    }
    const cores = escuro ? ["#d9ff5c", "#3ddc97", "#22b8e6"] : ["#0d0d0d", "#ff4f00", "#ffb38a"];
    for (const id of ["hab-iso", "hab-iso-glow"]) map.setPaintProperty(id, "line-color", passo("t", cores, [6, 11]));
    map.setPaintProperty("hab-iso-glow", "line-opacity", escuro ? 0.6 : 0);
    map.easeTo({ pitch: t.pitch, bearing: t.pitch ? -14 : 0, duration: reduced() ? 0 : 1200 });
  }, [ready, theme]);

  // entrada em cena
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const camera = { center: [-46.64, -23.57] as [number, number], zoom: 10.8, pitch: themes[latest.current.theme].pitch, bearing: -14 };
    if (reduced()) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: 2600 });
  }, [ready]);

  // ocorrências e trilhos
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setLayoutProperty("hab-fill", "visibility", familia ? "visible" : "none");
    if (familia) {
      map.setFilter("hab-fill", ["!=", ["get", familia], null]);
      map.setPaintProperty("hab-fill", "fill-color", passo(familia, themes[theme].ramp, data.meta.quebras[familia]));
    }
    for (const id of RAIL) map.setLayoutProperty(id, "visibility", trilhos ? "visible" : "none");
  }, [ready, theme, familia, trilhos, data]);

  // nota em 3D: quanto mais combina, mais alto e mais claro
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const source = map.getSource("hab-score") as maplibregl.GeoJSONSource;
    if (!notas) {
      source.setData(vazio);
      return;
    }
    source.setData({
      type: "FeatureCollection",
      features: data.cells.features.filter((f) => notas.valores.has(f.properties.h3))
        .map((f) => ({ ...f, properties: { nota: Math.round(notas.valores.get(f.properties.h3)!) } })),
    });
    map.setPaintProperty("hab-score", "fill-extrusion-color", passo("nota", themes[theme].nota, notas.cortes));
    const alto = themes[theme].pitch
      ? (["interpolate", ["exponential", 1.06], ["get", "nota"], notas.cortes[0] ?? 0, 0, 100, 2600] as Expr)
      : 0;
    map.setPaintProperty("hab-score", "fill-extrusion-height", 0);
    const timer = setTimeout(() => map.setPaintProperty("hab-score", "fill-extrusion-height", alto), 60);
    return () => clearTimeout(timer);
  }, [ready, notas, theme, data]);

  // alcance de transporte público a partir do lugar
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("hab-alcance") as maplibregl.GeoJSONSource).setData(alcance ? {
      type: "FeatureCollection",
      features: data.cells.features.filter((f) => alcance.has(f.properties.h3))
        .map((f) => ({ ...f, properties: { t: alcance.get(f.properties.h3)! } })),
    } : vazio);
    map.setPaintProperty("hab-alcance", "fill-color", passo("t", latest.current.theme === "claro" ? ["#0d0d0d", "#ff4f00", "#9a9e97", "#cfd2cb"] : ["#d9ff5c", "#3ddc97", "#22b8e6", "#7c5cff"], [16, 31, 46]));
  }, [ready, alcance, data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    (map.getSource("hab-iso") as maplibregl.GeoJSONSource).setData(entorno?.isocrona ?? vazio);
  }, [ready, entorno]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const ate: maplibregl.FilterSpecification = ["<=", ["get", "t"], minuto];
    for (const id of ["hab-iso", "hab-iso-glow", "hab-alcance"]) map.setFilter(id, ate);
  }, [ready, minuto]);

  // trajetos reais até o serviço mais próximo de cada tipo, desenhando-se pela rua
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const source = map.getSource("hab-rotas") as maplibregl.GeoJSONSource;
    const proximos = entorno?.proximos ?? [];
    const rotulos: maplibregl.Marker[] = [];
    const draw = (fracao: number) => source.setData({
      type: "FeatureCollection",
      features: proximos.filter((p) => p.trajeto.length > 1).map((p) => ({
        type: "Feature", properties: { cor: categorias[p.tipo].cor },
        geometry: { type: "LineString", coordinates: p.trajeto.slice(0, Math.max(2, Math.ceil(p.trajeto.length * fracao))) },
      })),
    });
    const ocupados: maplibregl.Point[] = [];
    const fim = () => proximos.forEach((p) => {
      const tela = map.project(p.ponto);
      let sobe = 4;
      while (ocupados.some((o) => Math.abs(o.x - tela.x) < 150 && Math.abs(o.y - (tela.y - sobe)) < 30)) sobe += 30;
      ocupados.push(new maplibregl.Point(tela.x, tela.y - sobe));
      const element = document.createElement("div");
      element.className = "ponta";
      element.style.setProperty("--cor", categorias[p.tipo].cor);
      element.title = p.nome;
      element.append(Object.assign(document.createElement("b"), { textContent: `${p.minutos} min` }),
        document.createTextNode(` ${categorias[p.tipo].um}`));
      rotulos.push(new maplibregl.Marker({ element, anchor: "bottom", offset: [0, -sobe] }).setLngLat(p.ponto).addTo(map));
    });
    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const f = Math.min(1, (now - start) / 1400);
      draw(f);
      if (f < 1) frame = requestAnimationFrame(step);
      else if (map.isMoving()) void map.once("moveend", fim);
      else fim();
    };
    if (reduced() || !proximos.length) {
      draw(1);
      fim();
    } else frame = requestAnimationFrame(step);
    return () => {
      map.off("moveend", fim);
      cancelAnimationFrame(frame);
      rotulos.forEach((m) => m.remove());
    };
  }, [ready, entorno]);

  // serviços: agrupados de longe, com nome de perto
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !pois) return;
    for (const tipo of listaCategorias) {
      const id = `poi-${tipo}`;
      if (!map.getSource(id)) {
        map.addImage(id, marcador(tipo), { pixelRatio: 2 });
        map.addSource(id, { type: "geojson", cluster: true, clusterRadius: 55, clusterMaxZoom: 13,
          data: { ...pois, features: pois.features.filter((f) => f.properties.tipo === tipo) } });
        map.addLayer({ id, type: "symbol", source: id,
          layout: {
            "icon-image": id, "icon-allow-overlap": true,
            "icon-size": ["interpolate", ["linear"], ["zoom"], 11, ["case", ["has", "point_count"], 0.95, 0.55], 16, 1.05],
            "text-field": ["step", ["zoom"], ["case", ["has", "point_count"], ["to-string", ["get", "point_count"]], ""], 15, ["get", "nome"]],
            "text-font": ["Noto Sans Bold"], "text-size": 11.5, "text-anchor": "top", "text-offset": [0, 1.2], "text-optional": true,
          },
          paint: { "text-color": categorias[tipo].cor, "text-halo-color": "#ffffff", "text-halo-width": 2 } });
        map.on("click", id, (e) => {
          const p = e.features![0].properties;
          if (p.point_count) map.easeTo({ center: e.lngLat, zoom: map.getZoom() + 2 });
          else new maplibregl.Popup({ className: "dica", offset: 14 }).setLngLat(e.lngLat)
            .setDOMContent(dica(String(p.nome || "Sem nome no mapa"), `${categorias[tipo].um}, segundo o OpenStreetMap`)).addTo(map);
        });
      }
      map.setLayoutProperty(id, "visibility", visiveis.has(tipo) ? "visible" : "none");
    }
  }, [ready, pois, visiveis]);

  // margem de erro da posição do primeiro lugar, calibrada pela classe de confiança
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const p = places[0];
    const raio = p?.confianca?.raio;
    const fonteIncerteza = map.getSource("hab-incerteza") as maplibregl.GeoJSONSource | undefined;
    if (!fonteIncerteza) return;
    if (!p || !raio) return void fonteIncerteza.setData(vazio);
    const anel = Array.from({ length: 49 }, (_, k) => {
      const ang = (k / 48) * 2 * Math.PI;
      return [p.lng + (Math.cos(ang) * raio) / (111_320 * Math.cos((p.lat * Math.PI) / 180)), p.lat + (Math.sin(ang) * raio) / 111_320];
    });
    fonteIncerteza.setData({ type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [anel] } });
  }, [ready, places]);

  // marcadores dos lugares e destinos: podem ser arrastados ou movidos com as setas
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const marker = (tipo: "lugar" | "destino", i: number, texto: string, ponto: [number, number]) => {
      const element = document.createElement("div");
      element.className = tipo === "lugar" ? `alvo${places[i]?.confianca?.nivel === "baixa" ? " incerto" : ""}` : "alvo destino";
      element.textContent = texto;
      element.tabIndex = 0;
      element.setAttribute("role", "button");
      element.setAttribute("aria-label", `${tipo === "lugar" ? "Lugar" : "Destino"} ${texto}. Arraste ou use as setas para mover.`);
      const m = new maplibregl.Marker({ element, draggable: true }).setLngLat(ponto).addTo(map);
      const mover = () => {
        const p = m.getLngLat();
        latest.current.onMover(tipo, i, p.lng, p.lat);
      };
      m.on("dragend", mover);
      element.addEventListener("click", (e) => e.stopPropagation());
      let espera = 0;
      element.addEventListener("keydown", (e) => {
        const passo = { ArrowUp: [0, -24], ArrowDown: [0, 24], ArrowLeft: [-24, 0], ArrowRight: [24, 0] }[e.key];
        if (!passo) return;
        e.preventDefault();
        e.stopPropagation();
        const px = map.project(m.getLngLat());
        m.setLngLat(map.unproject([px.x + passo[0], px.y + passo[1]]));
        clearTimeout(espera);
        espera = window.setTimeout(mover, 900);
      });
      return m;
    };
    const todos = [
      ...places.map((p, i) => marker("lugar", i, "ABCD"[i], [p.lng, p.lat])),
      ...destinos.map((d, i) => marker("destino", i, String(i + 1), d)),
    ];
    return () => todos.forEach((m) => m.remove());
  }, [ready, places, destinos]);

  // trens desenhados andando sobre as linhas no modo Mobilidade: ilustração, não posição real
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !fluxo || reduced()) return;
    let frame = 0;
    let vivo = true;
    let trens: maplibregl.Marker[] = [];
    void fetch(fonte("linhas.geojson"))
      .then((r) => r.json() as Promise<GeoJSON.FeatureCollection<GeoJSON.LineString, { linha: string; cor?: string }>>)
      .then((l) => {
        if (!vivo) return;
        const maiores = new Map<string, (typeof l.features)[number]>();
        for (const f of l.features) {
          const atual = maiores.get(f.properties.linha);
          if (!atual || f.geometry.coordinates.length > atual.geometry.coordinates.length) maiores.set(f.properties.linha, f);
        }
        const rotas = [...maiores.values()].map((f) => {
          const pontos = f.geometry.coordinates as [number, number][];
          const dist = [0];
          for (let i = 1; i < pontos.length; i++) dist.push(dist[i - 1] + Math.hypot(pontos[i][0] - pontos[i - 1][0], pontos[i][1] - pontos[i - 1][1]));
          const element = document.createElement("div");
          element.className = "trem";
          element.setAttribute("aria-hidden", "true");
          element.style.setProperty("--cor", f.properties.cor ?? "#0455a1");
          element.innerHTML = '<svg viewBox="0 0 16 16"><rect x="3" y="2" width="10" height="11" rx="4"/><path d="M3 7h10M6 13l-2 2M10 13l2 2"/></svg>';
          return { pontos, dist, marker: new maplibregl.Marker({ element }).setLngLat(pontos[0]).addTo(map) };
        });
        trens = rotas.map((r) => r.marker);
        const andar = (agora: number) => {
          rotas.forEach((r, k) => {
            const total = r.dist[r.dist.length - 1];
            // vai e volta; velocidade visual, sem relação com a operação
            const x = (agora * 0.000004 + k * 0.037) % (2 * total);
            const d = x <= total ? x : 2 * total - x;
            const i = Math.max(1, r.dist.findIndex((v) => v >= d));
            const t = (d - r.dist[i - 1]) / (r.dist[i] - r.dist[i - 1] || 1);
            const [a, b] = [r.pontos[i - 1], r.pontos[i]];
            r.marker.setLngLat([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
          });
          frame = requestAnimationFrame(andar);
        };
        frame = requestAnimationFrame(andar);
      });
    return () => {
      vivo = false;
      cancelAnimationFrame(frame);
      trens.forEach((m) => m.remove());
    };
  }, [ready, fluxo]);

  // câmera: só quando o lugar muda
  const ultimo = places.at(-1);
  const chave = ultimo ? `${ultimo.lng},${ultimo.lat},${raio?.metros ?? 0}` : "";
  useEffect(() => {
    const map = mapRef.current;
    const alvo = latest.current.places.at(-1);
    if (!ready || !map || !alvo) return;
    const t = themes[latest.current.theme];
    const camera = {
      center: [alvo.lng, alvo.lat] as [number, number], zoom: latest.current.raio ? Math.min(15.2, Math.max(11.5, 15.6 - Math.log2(latest.current.raio.metros / 400))) : 14.7, padding: latest.current.padding,
      pitch: t.pitch ? 52 : 0, bearing: t.pitch ? 18 : 0,
    };
    if (reduced()) map.jumpTo(camera);
    else map.flyTo({ ...camera, speed: 0.8, curve: 1.5 });
  }, [ready, chave]);

  return (
    <>
      <div ref={box} className="map" aria-label="Mapa de São Paulo. Clique para abrir um lugar." />
      {erro && <p className="map-error" role="alert">{erro}</p>}
    </>
  );
}
