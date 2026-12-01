/** Direção B, "Observatório": imagem de satélite escurecida em tela cheia, sem caixas, um só sinal verde-limão. */
import { dados, MESES, mapa, maplibregl } from "./comum";

const map = mapa("mapa", { zoom: 11.2, center: [-46.65, -23.555] });
const d = await dados();
map.on("load", () => {
  const primeira = map.getStyle().layers.find((l) => l.type === "symbol")?.id;
  map.addSource("sat", { type: "raster", tileSize: 256, maxzoom: 19, tiles: ["https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"] });
  map.addLayer({ id: "sat", type: "raster", source: "sat", paint: { "raster-brightness-max": 0.42, "raster-saturation": -0.75, "raster-contrast": 0.15 } }, primeira);
  for (const l of map.getStyle().layers) {
    if (l.type === "symbol") { map.setPaintProperty(l.id, "text-color", "#cfd8db"); map.setPaintProperty(l.id, "text-halo-color", "#05080a"); }
    if (l.type === "line" || (l.type === "fill" && l.id !== "sat")) map.setLayoutProperty(l.id, "visibility", "none");
  }
  map.addSource("linhas", { type: "geojson", data: d.linhas });
  map.addLayer({ id: "linhas", type: "line", source: "linhas", layout: { "line-cap": "round" }, paint: { "line-color": ["get", "cor"], "line-width": 2.2, "line-opacity": 0.9 } });
  map.addSource("est", { type: "geojson", data: d.estacoes });
  map.addLayer({ id: "est", type: "circle", source: "est", paint: { "circle-radius": ["case", [">", ["get", "n"], 1], 4, 2.4], "circle-color": "#05080a", "circle-stroke-color": "#e8eef0", "circle-stroke-width": 1.2 } });

  // alvo com nome na estação apontada
  const el = document.createElement("div");
  el.className = "alvo";
  const etiqueta = document.createElement("div");
  etiqueta.className = "etiqueta";
  el.append(etiqueta);
  const alvo = new maplibregl.Marker({ element: el });
  map.on("mousemove", "est", (e) => {
    const f = e.features![0] as unknown as GeoJSON.Feature<GeoJSON.Point, { nome: string; n: number }>;
    etiqueta.innerHTML = `<b>${f.properties.nome}</b>${f.properties.n > 1 ? "baldeação" : "estação"}`;
    alvo.setLngLat(f.geometry.coordinates as [number, number]).addTo(map);
  });
  map.on("mouseleave", "est", () => alvo.remove());
});

// série de furtos: linha que se desenha e número que acompanha o mês apontado
const serie = d.seg.cidade.furto.serie.map((v) => v ?? 0);
const svg = document.getElementById("serie")!;
const max = Math.max(...serie);
const x = (i: number) => (i / (serie.length - 1)) * 1000;
const y = (v: number) => 90 - (v / max) * 80;
const caminho = serie.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("");
svg.insertAdjacentHTML("beforeend", `<path class="area" d="${caminho}L1000 96L0 96Z"/><path id="linha" d="${caminho}"/>`);
const linha = svg.querySelector<SVGPathElement>("#linha")!;
const comp = linha.getTotalLength();
linha.style.strokeDasharray = `${comp}`;
linha.style.strokeDashoffset = `${comp}`;
linha.animate([{ strokeDashoffset: comp }, { strokeDashoffset: 0 }], { duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1800, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
const mostrar = (i: number) => {
  const [a, m] = d.seg.meses[i];
  document.getElementById("valor")!.textContent = serie[i].toLocaleString("pt-BR");
  const antes = serie[i - 12];
  const delta = antes ? ((serie[i] - antes) / antes) * 100 : null;
  document.getElementById("legenda")!.innerHTML = `furtos em ${MESES[m - 1]}/${a}${delta === null ? "" : ` · <em>${delta > 0 ? "+" : ""}${delta.toFixed(1)}%</em> sobre o mesmo mês do ano anterior`}`;
};
mostrar(serie.length - 1);
svg.addEventListener("pointermove", (e) => {
  const r = svg.getBoundingClientRect();
  mostrar(Math.max(0, Math.min(serie.length - 1, Math.round(((e.clientX - r.left) / r.width) * (serie.length - 1)))));
});
svg.addEventListener("pointerleave", () => mostrar(serie.length - 1));
