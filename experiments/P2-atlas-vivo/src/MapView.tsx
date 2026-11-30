import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import { categorias, listaCategorias, marcador, type Categoria } from "./categorias";
import type { Dados, Familia, Linha, Place } from "./data";
import { circulo } from "./geo";
import { nomeDa } from "./linhas";
import { pinImage } from "./pins";
import { faixasNota, themes, type Theme, type ThemeId } from "./themes";
import type { Pois, Proximo } from "./vizinhanca";

maplibregl.setWorkerUrl(workerUrl);
type Maplibre = maplibregl.Marker;

interface Props {
  data: Dados;
  theme: ThemeId;
  familia: Familia | null;
  trilhos: boolean;
  numeros: boolean;
  places: Place[];
  /** nota por hexágono no modo Descobrir; null fora dele */
  notas: Map<string, number> | null;
  trabalho: [number, number] | null;
  pois: Pois | null;
  visiveis: Set<Categoria>;
  /** o mais próximo de cada tipo em volta do lugar aberto */
  proximos: Proximo[];
  /** espaço ocupado pelos painéis flutuantes, para centralizar o lugar na área livre */
  padding: maplibregl.PaddingOptions;
  onPick: (lng: number, lat: number) => void;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const STATIONS = ["hab-pin", "hab-pin-name"];
const RAIL = ["hab-rail-casing", "hab-rail", "hab-rail-name", ...STATIONS];

function fill(theme: Theme, familia: Familia, quebras: number[]): maplibregl.ExpressionSpecification {
  const step: unknown[] = ["step", ["get", familia], theme.ramp[0]];
  quebras.forEach((cut, i) => step.push(cut, theme.ramp[i + 1]));
  return step as maplibregl.ExpressionSpecification;
}

function paintBase(map: maplibregl.Map, t: Theme) {
  for (const layer of map.getStyle().layers) {
    const { id, type } = layer;
    if (id.startsWith("hab-")) continue;
    const set = (prop: keyof maplibregl.AllPaintProperties, value: string) => map.setPaintProperty(id, prop, value);
    if (type === "background") set("background-color", t.land);
    else if (type === "fill") {
      const color = id.includes("water") ? t.water : /park|wood/.test(id) ? t.green : id === "building" ? t.building : t.land;
      set("fill-color", color);
      if (id === "building") set("fill-outline-color", t.roadCase);
    } else if (type === "line") {
      set("line-color", id.includes("water") ? t.water : /casing|railway|boundary/.test(id) ? t.roadCase : t.road);
    } else if (type === "symbol") {
      set("text-color", t.label);
      set("text-halo-color", t.halo);
    }
  }
}

export function MapView({ data, theme, familia, trilhos, numeros, places, notas, trabalho, pois, visiveis, proximos, padding, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markers = useRef<maplibregl.Marker[]>([]);
  const pick = useRef(onPick);
  pick.current = onPick;
  const space = useRef(padding);
  space.current = padding;
  const [ready, setReady] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!,
      style: "https://tiles.openfreemap.org/styles/positron",
      center: [-46.64, -23.56],
      zoom: 10.8,
      minZoom: 9,
      maxPitch: 65,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    map.addControl(new maplibregl.FullscreenControl({ container: document.documentElement }), "top-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
    // à esquerda para o painel do dossiê nunca cobrir a atribuição obrigatória
    map.addControl(new maplibregl.AttributionControl({ compact: false }), "bottom-left");
    map.on("error", (e) => setErro(e.error?.message ?? "Falha no mapa"));
    map.on("load", () => {
      const first = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
      // um marcador por cor de linha; a estação usa a cor da primeira linha que a serve
      const stations = {
        ...data.stations,
        features: data.stations.features.map((f) => {
          const cor = (JSON.parse(f.properties.linhas) as Linha[])[0].cor;
          if (!map.hasImage(`pin-${cor}`)) map.addImage(`pin-${cor}`, pinImage(cor), { pixelRatio: 2 });
          return { ...f, properties: { ...f.properties, pin: `pin-${cor}` } };
        }),
      };
      map.addSource("hab-cells", { type: "geojson", data: data.cells });
      map.addSource("hab-centers", {
        type: "geojson",
        data: {
          ...data.cells,
          features: data.cells.features.map((f) => {
            const ring = f.geometry.coordinates[0].slice(1);
            const mean = (i: number) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length;
            return { ...f, geometry: { type: "Point" as const, coordinates: [mean(0), mean(1)] } };
          }),
        },
      });
      map.addSource("hab-score", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addSource("hab-city", { type: "geojson", data: "/gen/municipio.geojson" });
      map.addSource("hab-lines", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      void fetch("/gen/linhas.geojson")
        .then((r) => r.json() as Promise<GeoJSON.FeatureCollection<GeoJSON.LineString, { linha: string }>>)
        .then((linhas) => (map.getSource("hab-lines") as maplibregl.GeoJSONSource | undefined)?.setData({
          ...linhas,
          features: linhas.features.map((f) => ({ ...f, properties: { ...f.properties!, rotulo: nomeDa(f.properties.linha) } })),
        }));
      map.addSource("hab-raio", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addSource("hab-stations", { type: "geojson", data: stations });
      map.addSource("hab-picked", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "hab-3d", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13.5,
        paint: { "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-opacity": 0.92 },
      }, first);
      map.addLayer({
        id: "hab-fill", type: "fill", source: "hab-cells",
        paint: { "fill-opacity": 0.55, "fill-color-transition": { duration: 500 } },
      }, first);
      map.addLayer({
        id: "hab-score", type: "fill", source: "hab-score",
        paint: {
          "fill-opacity": 0.72,
          "fill-color": ["step", ["get", "nota"], faixasNota[4][1], 40, faixasNota[3][1], 55, faixasNota[2][1], 70, faixasNota[1][1], 82, faixasNota[0][1]],
        },
      }, first);
      map.addLayer({ id: "hab-edge", type: "line", source: "hab-cells", paint: { "line-width": 0.8, "line-opacity": 0.35 } }, first);
      map.addLayer({
        id: "hab-low", type: "line", source: "hab-cells", filter: ["==", ["get", "baixa_precisao"], true],
        paint: { "line-width": 1.8, "line-dasharray": [2, 2] },
      }, first);
      map.addLayer({ id: "hab-city", type: "line", source: "hab-city", paint: { "line-width": 1.6, "line-opacity": 0.7 } });
      map.addLayer({
        id: "hab-rail-casing", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 9, 3.4, 15, 10], "line-opacity": 0.9 },
      });
      map.addLayer({
        id: "hab-rail", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "cor"], "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.8, 15, 6] },
      });
      // um texto por linha: o nome acompanha o traçado
      map.addLayer({
        id: "hab-rail-name", type: "symbol", source: "hab-lines", minzoom: 10,
        layout: {
          "symbol-placement": "line", "symbol-spacing": 260, "text-field": ["get", "rotulo"], "text-font": ["Noto Sans Bold"],
          "text-size": ["interpolate", ["linear"], ["zoom"], 10, 10.5, 15, 14], "text-offset": [0, -1], "text-keep-upright": true,
        },
        paint: { "text-halo-width": 2.4 },
      });
      map.addLayer({
        id: "hab-raio", type: "line", source: "hab-raio", filter: ["==", ["get", "k"], "anel"],
        paint: { "line-width": 2, "line-dasharray": [2, 2], "line-color": "#111111" },
      });
      map.addLayer({
        id: "hab-liga", type: "line", source: "hab-raio", filter: ["==", ["get", "k"], "liga"],
        layout: { "line-cap": "round" }, paint: { "line-width": 3.5, "line-color": ["get", "cor"] },
      });
      map.addLayer({
        id: "hab-guia", type: "line", source: "hab-raio", filter: ["==", ["get", "k"], "guia"],
        paint: { "line-width": 1.5, "line-color": ["get", "cor"] },
      });
      map.addLayer({
        id: "hab-ponto", type: "circle", source: "hab-raio", filter: ["==", ["get", "k"], "ponto"],
        paint: { "circle-radius": 7, "circle-color": ["get", "cor"], "circle-stroke-color": "#ffffff", "circle-stroke-width": 2.5 },
      });
      map.addLayer({
        id: "hab-raio-texto", type: "symbol", source: "hab-raio", filter: ["==", ["get", "k"], "anel"],
        layout: { "symbol-placement": "line", "symbol-spacing": 280, "text-field": ["get", "texto"], "text-font": ["Noto Sans Bold"], "text-size": 11 },
        paint: { "text-halo-color": "#ffffff", "text-halo-width": 2.5, "text-color": "#111111" },
      });
      map.addLayer({
        id: "hab-num", type: "symbol", source: "hab-centers", minzoom: 12.6,
        layout: { "text-font": ["Noto Sans Bold"], "text-size": 15, "text-allow-overlap": true, "text-offset": [0, 0.9] },
        paint: { "text-halo-width": 2 },
      });
      map.addLayer({
        id: "hab-pin", type: "symbol", source: "hab-stations",
        layout: {
          "icon-image": ["get", "pin"], "icon-anchor": "bottom", "icon-allow-overlap": true, "icon-ignore-placement": true,
          "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.34, 12, 0.75, 15, 1.15],
        },
      });
      map.addLayer({
        id: "hab-pin-name", type: "symbol", source: "hab-stations", minzoom: 12,
        layout: { "text-field": ["get", "nome"], "text-font": ["Noto Sans Bold"], "text-size": 11.5, "text-anchor": "top", "text-offset": [0, 0.2] },
        paint: { "text-halo-width": 1.6 },
      });
      map.addLayer({ id: "hab-picked", type: "line", source: "hab-picked", paint: { "line-width": 3.5 } });
      // dica ao passar o mouse: explica o que se está vendo
      const dica = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 14, className: "dica" });
      const mostrar = (layer: string, texto: (p: Record<string, unknown>) => [string, string]) => {
        map.on("mousemove", layer, (e) => {
          const [titulo, detalhe] = texto(e.features![0].properties);
          const box = document.createElement("div");
          box.append(Object.assign(document.createElement("b"), { textContent: titulo }),
            Object.assign(document.createElement("span"), { textContent: detalhe }));
          dica.setLngLat(e.lngLat).setDOMContent(box).addTo(map);
        });
        map.on("mouseleave", layer, () => dica.remove());
      };
      mostrar("hab-score", (p) => [`${p.nota} de 100`, "o quanto esta área combina com você. Clique para abrir."]);
      mostrar("hab-rail", (p) => [String(p.rotulo), "trajeto de metrô ou trem"]);
      mostrar("hab-pin", (p) => [String(p.nome), "estação. Clique para ver o entorno."]);
      map.on("mouseenter", "hab-pin", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "hab-pin", () => (map.getCanvas().style.cursor = ""));
      setReady(true);
    });
    map.on("click", (e) => {
      const pin = map.getLayer("hab-pin") && map.queryRenderedFeatures(e.point, { layers: ["hab-pin"] })[0];
      const at = pin ? (pin.geometry as GeoJSON.Point).coordinates : [e.lngLat.lng, e.lngLat.lat];
      pick.current(at[0], at[1]);
    });
    return () => {
      setReady(false);
      map.remove();
    };
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const t = themes[theme];
    const night = theme === "noite";
    map.setPaintProperty("hab-rail-name", "text-color", night ? "#ffffff" : "#111111");
    map.setPaintProperty("hab-rail-name", "text-halo-color", night ? "#111214" : "#ffffff");
    paintBase(map, t);
    map.setPaintProperty("hab-3d", "fill-extrusion-color", t.building);
    // na maquete a cor fica mais leve para o volume continuar legível
    map.setPaintProperty("hab-fill", "fill-opacity", t.pitch ? 0.3 : 0.55);
    map.setLayoutProperty("hab-3d", "visibility", t.pitch ? "visible" : "none");
    for (const id of ["hab-edge", "hab-low", "hab-city", "hab-picked"]) map.setPaintProperty(id, "line-color", t.limit);
    // contorno claro mantém as cores oficiais das linhas legíveis em qualquer fundo
    map.setPaintProperty("hab-rail-casing", "line-color", night ? "#e8eeff" : "#ffffff");
    for (const id of ["hab-num", "hab-pin-name"]) {
      map.setPaintProperty(id, "text-color", night ? "#ffffff" : "#101a3a");
      map.setPaintProperty(id, "text-halo-color", night ? "#0a1026" : "#ffffff");
    }
    // a maquete só tem volume de perto
    const zoom = t.pitch ? Math.max(map.getZoom(), 15) : map.getZoom();
    map.easeTo({ pitch: t.pitch, zoom, duration: reduced() ? 0 : 700 });
  }, [ready, theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const id of ["hab-fill", "hab-edge", "hab-low"]) map.setLayoutProperty(id, "visibility", familia ? "visible" : "none");
    map.setLayoutProperty("hab-num", "visibility", familia && numeros ? "visible" : "none");
    if (familia) {
      for (const id of ["hab-fill", "hab-edge", "hab-num"]) map.setFilter(id, ["!=", ["get", familia], null]);
      map.setPaintProperty("hab-fill", "fill-color", fill(themes[theme], familia, data.meta.quebras[familia]));
      map.setLayoutProperty("hab-num", "text-field", ["to-string", ["get", familia]]);
    }
    for (const id of RAIL) map.setLayoutProperty(id, "visibility", trilhos ? "visible" : "none");
  }, [ready, theme, familia, trilhos, numeros, data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const features = notas
      ? data.cells.features
          .filter((f) => notas.has(f.properties.h3))
          .map((f) => ({ ...f, properties: { nota: notas.get(f.properties.h3)! } }))
      : [];
    (map.getSource("hab-score") as maplibregl.GeoJSONSource).setData({ type: "FeatureCollection", features });
  }, [ready, notas, data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !trabalho) return;
    const element = document.createElement("div");
    element.className = "alvo trabalho";
    element.textContent = "T";
    element.title = "Trabalho";
    const marker = new maplibregl.Marker({ element }).setLngLat(trabalho).addTo(map);
    return () => {
      marker.remove();
    };
  }, [ready, trabalho]);

  // marcadores de serviços: agrupados de longe, com nome de perto
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !pois) return;
    for (const tipo of listaCategorias) {
      const id = `poi-${tipo}`;
      if (!map.getSource(id)) {
        map.addImage(id, marcador(tipo), { pixelRatio: 2 });
        map.addSource(id, {
          type: "geojson", cluster: true, clusterRadius: 55, clusterMaxZoom: 13,
          data: { ...pois, features: pois.features.filter((f) => f.properties.tipo === tipo) },
        });
        map.addLayer({
          id, type: "symbol", source: id,
          layout: {
            "icon-image": id, "icon-allow-overlap": true,
            "icon-size": ["interpolate", ["linear"], ["zoom"], 11, ["case", ["has", "point_count"], 0.95, 0.55], 16, 1.05],
            "text-field": ["step", ["zoom"], ["case", ["has", "point_count"], ["to-string", ["get", "point_count"]], ""], 15, ["get", "nome"]],
            "text-font": ["Noto Sans Bold"], "text-size": 11.5, "text-anchor": "top", "text-offset": [0, 1.2], "text-optional": true,
          },
          paint: { "text-color": categorias[tipo].cor, "text-halo-color": "#ffffff", "text-halo-width": 2 },
        });
        map.on("mouseenter", id, () => (map.getCanvas().style.cursor = "pointer"));
        map.on("mouseleave", id, () => (map.getCanvas().style.cursor = ""));
        map.on("click", id, (e) => {
          const p = e.features![0].properties;
          if (p.point_count) {
            map.easeTo({ center: e.lngLat, zoom: map.getZoom() + 2 });
            return;
          }
          const box = document.createElement("div");
          box.append(Object.assign(document.createElement("b"), { textContent: String(p.nome || "Sem nome no mapa") }),
            Object.assign(document.createElement("span"), { textContent: `${categorias[tipo].um}, segundo o OpenStreetMap` }));
          new maplibregl.Popup({ className: "dica", offset: 14 }).setLngLat(e.lngLat).setDOMContent(box).addTo(map);
        });
      }
      map.setLayoutProperty(id, "visibility", visiveis.has(tipo) ? "visible" : "none");
    }
  }, [ready, pois, visiveis]);

  // anéis de 400 e 800 m que se abrem, com ligações até o mais próximo de cada tipo
  useEffect(() => {
    const map = mapRef.current;
    const last = places.at(-1);
    if (!ready || !map) return;
    const source = map.getSource("hab-raio") as maplibregl.GeoJSONSource;
    if (!last || notas) {
      source.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    const centro: [number, number] = [last.lng, last.lat];
    const rotulos: Maplibre[] = [];
    let guias: GeoJSON.Feature[] = [];
    const draw = (t: number) => {
      const linha = (coordinates: [number, number][], properties: object) =>
        ({ type: "Feature" as const, properties, geometry: { type: "LineString" as const, coordinates } });
      source.setData({
        type: "FeatureCollection",
        features: [
          linha(circulo(centro, 400 * t), { k: "anel", texto: "400 m em linha reta" }),
          linha(circulo(centro, 800 * t), { k: "anel", texto: "800 m em linha reta" }),
          ...proximos.map((p) => linha(
            [centro, [centro[0] + (p.ponto[0] - centro[0]) * t, centro[1] + (p.ponto[1] - centro[1]) * t]],
            { k: "liga", cor: categorias[p.tipo].cor },
          )),
          ...guias,
        ],
      });
    };
    const fim = () => {
    [...proximos].sort((a, b) => a.ponto[0] - b.ponto[0]).forEach((p, i) => {
      const esquerda = i < Math.ceil(proximos.length / 2);
      const linha = esquerda ? i : i - Math.ceil(proximos.length / 2);
      const element = document.createElement("div");
      element.className = "ponta";
      element.style.setProperty("--cor", categorias[p.tipo].cor);
      element.textContent = `${p.nome || categorias[p.tipo].um} · ${Math.round(p.metros / 10) * 10} m`;
      const centroTela = map.project(centro);
      const alvo = centroTela.add(new maplibregl.Point(esquerda ? -150 : 150, (linha - 1) * 46));
      const fimDoRotulo = map.unproject(alvo);
      rotulos.push(new maplibregl.Marker({ element, anchor: esquerda ? "right" : "left" }).setLngLat(fimDoRotulo).addTo(map));
      const cor = categorias[p.tipo].cor;
      guias.push(
        { type: "Feature", properties: { k: "guia", cor }, geometry: { type: "LineString", coordinates: [p.ponto, [fimDoRotulo.lng, fimDoRotulo.lat]] } },
        { type: "Feature", properties: { k: "ponto", cor }, geometry: { type: "Point", coordinates: p.ponto } },
      );
    });
    draw(1);
    };
    let frame = 0;
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / 1100);
      draw(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(step);
      else if (map.isMoving()) void map.once("moveend", fim);
      else fim();
    };
    if (reduced()) {
      draw(1);
      fim();
    } else frame = requestAnimationFrame(step);
    return () => {
      map.off("moveend", fim);
      cancelAnimationFrame(frame);
      rotulos.forEach((m) => m.remove());
    };
  }, [ready, places, proximos, notas]);


  // a câmera só se move quando o lugar muda, não quando o estilo muda
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const features = places.flatMap((p) => data.cells.features.filter((f) => f.properties.h3 === p.cell?.h3));
    (map.getSource("hab-picked") as maplibregl.GeoJSONSource).setData({ type: "FeatureCollection", features });
    markers.current.forEach((m) => m.remove());
    markers.current = places.map((p, i) => {
      const element = document.createElement("div");
      element.className = "alvo";
      element.textContent = "AB"[i];
      return new maplibregl.Marker({ element }).setLngLat([p.lng, p.lat]).addTo(map);
    });
    const last = places.at(-1);
    if (!last) return;
    const camera = { center: [last.lng, last.lat] as [number, number], zoom: Math.max(map.getZoom(), 15), padding: space.current };
    if (reduced()) map.jumpTo(camera);
    else map.flyTo({ ...camera, speed: 0.9, curve: 1.3 });
  }, [ready, places, data]);

  return (
    <>
      <div ref={box} className="map" aria-label="Mapa de São Paulo. Clique para abrir um lugar." />
      {erro && <p className="map-error vidro" role="alert">{erro}</p>}
    </>
  );
}
