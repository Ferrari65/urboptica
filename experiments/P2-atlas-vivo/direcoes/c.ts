/** Direção C, "Maquete": cidade em relevo de preço, luz de dia, folha editorial com foto real. */
import capas from "../src/capas.json";
import { dados, mapa, reais, tingir } from "./comum";

const CORES = ["#e6ecd8", "#b9d6b0", "#7fb59d", "#3f8a80", "#0f5b56"];
const CORTES = [3500, 4500, 5500, 7000];
const map = mapa("mapa", { pitch: 58, bearing: -24, zoom: 11, center: [-46.655, -23.585] });
const d = await dados();
const degraus = document.getElementById("degraus")!;
CORES.forEach((c) => degraus.insertAdjacentHTML("beforeend", `<i style="background:${c}"></i>`));

// foto real e creditada da estação mais próxima do centro do distrito, quando houver capa escolhida
const est = d.estacoes.features;
const fotoPerto = (centro: [number, number]) => {
  let melhor: { nome: string; dist: number } | null = null;
  for (const f of est) {
    const [x, y] = f.geometry.coordinates;
    const dist = Math.hypot(x - centro[0], y - centro[1]);
    if ((capas as Record<string, unknown>)[f.properties.nome] && (!melhor || dist < melhor.dist)) melhor = { nome: f.properties.nome, dist };
  }
  return melhor && melhor.dist < 0.02 ? { nome: melhor.nome, ...(capas as Record<string, { url: string; autor: string; licenca: string; data: string }>)[melhor.nome] } : null;
};

map.on("load", () => {
  tingir(map, { terra: "#eef1ec", agua: "#bcd3d6", via: "#ffffff", rotulo: "#55625f", halo: "#eef1ec", verde: "#dfe8d8" });
  map.setLight({ anchor: "map", position: [1.4, 210, 40], intensity: 0.45 });
  map.addSource("dist", { type: "geojson", data: d.distritos, promoteId: "id" });
  map.addLayer({ id: "dist", type: "fill-extrusion", source: "dist", paint: {
    "fill-extrusion-color": ["case", ["boolean", ["feature-state", "sel"], false], "#e0a100",
      ["step", ["coalesce", ["get", "m2"], 0], "#d6d9d3", 1, CORES[0], CORTES[0], CORES[1], CORTES[1], CORES[2], CORTES[2], CORES[3], CORTES[3], CORES[4]]],
    "fill-extrusion-height": ["*", ["coalesce", ["get", "m2"], 0], 0.32],
    "fill-extrusion-opacity": 0.92,
    "fill-extrusion-vertical-gradient": true,
  } });
  map.addSource("linhas", { type: "geojson", data: d.linhas });
  map.addLayer({ id: "linhas", type: "line", source: "linhas", paint: { "line-color": ["get", "cor"], "line-width": 2.4 } }, "dist");
  // abertura: a maquete cresce uma vez
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const ini = performance.now();
    const crescer = (t: number) => {
      const f = Math.min(1, (t - ini) / 1600);
      map.setPaintProperty("dist", "fill-extrusion-height", ["*", ["coalesce", ["get", "m2"], 0], 0.32 * (1 - (1 - f) ** 3)]);
      if (f < 1) requestAnimationFrame(crescer);
    };
    requestAnimationFrame(crescer);
  }
  let sel: string | null = null;
  map.on("mousemove", "dist", (e) => {
    const p = e.features![0].properties as { id: string; nome: string };
    if (p.id === sel) return;
    if (sel) map.setFeatureState({ source: "dist", id: sel }, { sel: false });
    sel = p.id;
    map.setFeatureState({ source: "dist", id: sel }, { sel: true });
    const f = d.distritos.features.find((x) => x.properties.id === p.id)!.properties;
    const v = f.anos["2025"];
    document.getElementById("sobre")!.textContent = "Distrito";
    document.getElementById("nome")!.textContent = f.nome;
    document.getElementById("m2")!.textContent = v ? reais(v[1]) : "sem dado";
    document.getElementById("vendas")!.textContent = v ? v[0].toLocaleString("pt-BR") : "—";
    const foto = fotoPerto(f.centro);
    const img = document.getElementById("foto") as HTMLImageElement;
    document.getElementById("quadro")!.hidden = !foto;
    if (foto) { img.src = foto.url; img.alt = `Foto perto da estação ${foto.nome}`; }
    document.getElementById("credito")!.textContent = foto ? `perto de ${foto.nome} · ${foto.data.split("-").reverse().join("/")} · ${foto.autor}, ${foto.licenca}` : "";
  });
});
