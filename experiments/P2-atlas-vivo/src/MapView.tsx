import * as maplibregl from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import type { Dados, Familia, Place } from "./data";
import { themes, type Theme, type ThemeId } from "./themes";

maplibregl.setWorkerUrl(workerUrl);

interface Props {
  data: Dados;
  theme: ThemeId;
  familia: Familia | null;
  trilhos: boolean;
  places: Place[];
  onPick: (lng: number, lat: number) => void;
}

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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

export function MapView({ data, theme, familia, trilhos, places, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const pick = useRef(onPick);
  pick.current = onPick;
  const [ready, setReady] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    const map = new maplibregl.Map({
      container: box.current!,
      style: "https://tiles.openfreemap.org/styles/positron",
      center: [-46.64, -23.56],
      zoom: 10.6,
      minZoom: 9,
      maxPitch: 65,
      attributionControl: { compact: false },
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-right");
    map.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-right");
    map.on("error", (e) => setErro(e.error?.message ?? "Falha no mapa"));
    map.on("load", () => {
      const first = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
      map.addSource("hab-cells", { type: "geojson", data: data.cells });
      map.addSource("hab-city", { type: "geojson", data: "/gen/municipio.geojson" });
      map.addSource("hab-lines", { type: "geojson", data: "/gen/linhas.geojson" });
      map.addSource("hab-stations", { type: "geojson", data: data.stations });
      map.addSource("hab-picked", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
      map.addLayer({
        id: "hab-3d", type: "fill-extrusion", source: "openmaptiles", "source-layer": "building", minzoom: 13.5,
        paint: { "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-opacity": 0.92 },
      }, first);
      map.addLayer({ id: "hab-fill", type: "fill", source: "hab-cells", paint: { "fill-opacity": 0.5 } }, first);
      map.addLayer({
        id: "hab-low", type: "line", source: "hab-cells", filter: ["==", ["get", "baixa_precisao"], true],
        paint: { "line-width": 1.6, "line-dasharray": [2, 2] },
      }, first);
      map.addLayer({ id: "hab-city", type: "line", source: "hab-city", paint: { "line-width": 1.2, "line-opacity": 0.55 } });
      map.addLayer({
        id: "hab-rail-casing", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 9, 3, 15, 8], "line-opacity": 0.85 },
      });
      map.addLayer({
        id: "hab-rail", type: "line", source: "hab-lines", layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": ["get", "cor"], "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.4, 15, 5] },
      });
      map.addLayer({
        id: "hab-stop", type: "circle", source: "hab-stations",
        paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 1.6, 15, 6], "circle-stroke-width": 1.4 },
      });
      map.addLayer({
        id: "hab-stop-name", type: "symbol", source: "hab-stations", minzoom: 12.5,
        layout: { "text-field": ["get", "nome"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-offset": [0, 1.1] },
        paint: { "text-halo-width": 1.4 },
      });
      map.addLayer({ id: "hab-picked", type: "line", source: "hab-picked", paint: { "line-width": 3 } });
      setReady(true);
    });
    map.on("click", (e) => pick.current(e.lngLat.lng, e.lngLat.lat));
    return () => {
      setReady(false);
      map.remove();
    };
  }, [data]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const t = themes[theme];
    paintBase(map, t);
    map.setPaintProperty("hab-3d", "fill-extrusion-color", t.building);
    map.setLayoutProperty("hab-3d", "visibility", t.pitch ? "visible" : "none");
    for (const id of ["hab-low", "hab-city", "hab-picked"]) map.setPaintProperty(id, "line-color", t.limit);
    // contorno claro mantém as cores oficiais das linhas legíveis em qualquer fundo
    map.setPaintProperty("hab-rail-casing", "line-color", theme === "ardosia" ? "#dfe7ee" : "#ffffff");
    map.setPaintProperty("hab-stop", "circle-color", t.halo);
    map.setPaintProperty("hab-stop", "circle-stroke-color", t.limit);
    map.setPaintProperty("hab-stop-name", "text-color", t.label);
    map.setPaintProperty("hab-stop-name", "text-halo-color", t.halo);
    // a maquete só tem volume de perto
    const zoom = t.pitch ? Math.max(map.getZoom(), 15) : map.getZoom();
    map.easeTo({ pitch: t.pitch, zoom, duration: reduced() ? 0 : 700 });
  }, [ready, theme]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const id of ["hab-fill", "hab-low"]) map.setLayoutProperty(id, "visibility", familia ? "visible" : "none");
    if (familia) {
      map.setFilter("hab-fill", ["!=", ["get", familia], null]);
      map.setPaintProperty("hab-fill", "fill-color", fill(themes[theme], familia, data.meta.quebras[familia]));
    }
    for (const id of ["hab-rail-casing", "hab-rail", "hab-stop", "hab-stop-name"]) {
      map.setLayoutProperty(id, "visibility", trilhos ? "visible" : "none");
    }
  }, [ready, theme, familia, trilhos, data]);

  // a câmera só se move quando o lugar muda, não quando o estilo muda
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const features = places.flatMap((p) => data.cells.features.filter((f) => f.properties.h3 === p.cell?.h3));
    (map.getSource("hab-picked") as maplibregl.GeoJSONSource).setData({ type: "FeatureCollection", features });
    const last = places.at(-1);
    if (!last) return;
    const camera = { center: [last.lng, last.lat] as [number, number], zoom: Math.max(map.getZoom(), 13) };
    if (reduced()) map.jumpTo(camera);
    else map.flyTo({ ...camera, speed: 0.9, curve: 1.2 });
  }, [ready, places, data]);

  return (
    <>
      <div ref={box} className="map" aria-label="Mapa de São Paulo. Clique para abrir um lugar." />
      {erro && <p className="map-error" role="alert">{erro}</p>}
    </>
  );
}
