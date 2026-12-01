/** Direção A, "Diagrama": linguagem de sinalização de transporte, papel e tinta, um único sinal laranja. */
import { dados, mapa, reais, tingir } from "./comum";

const map = mapa("mapa");
const d = await dados();
map.on("load", () => {
  tingir(map, { terra: "#eef0ec", agua: "#d3dcdf", via: "#ffffff", rotulo: "#6f746d", halo: "#eef0ec", verde: "#e3e8df" });
  map.addSource("dist", { type: "geojson", data: d.distritos, promoteId: "id" });
  // preço em cinza de tinta; o selecionado em laranja
  map.addLayer({ id: "dist", type: "fill", source: "dist", paint: {
    "fill-color": ["case", ["boolean", ["feature-state", "sel"], false], "#ff4f00",
      ["step", ["coalesce", ["get", "m2"], 0], "#eef0ec", 1, "#d9dcd6", 4000, "#b8bcb5", 6000, "#8b8f89", 8000, "#4a4d48"]],
    "fill-opacity": 0.9 } });
  map.addLayer({ id: "dist-borda", type: "line", source: "dist", paint: { "line-color": "#f6f7f5", "line-width": 1.2 } });
  map.addSource("linhas", { type: "geojson", data: d.linhas });
  map.addLayer({ id: "linhas-casco", type: "line", source: "linhas", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#f6f7f5", "line-width": 9 } });
  map.addLayer({ id: "linhas", type: "line", source: "linhas", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "cor"], "line-width": 5 } });
  map.addSource("est", { type: "geojson", data: d.estacoes });
  // estação comum: anel; baldeação: anel grosso e maior
  map.addLayer({ id: "est", type: "circle", source: "est", paint: {
    "circle-radius": ["interpolate", ["linear"], ["zoom"], 10, ["case", [">", ["get", "n"], 1], 5, 2.6], 14, ["case", [">", ["get", "n"], 1], 10, 6]],
    "circle-color": "#ffffff", "circle-stroke-color": "#0d0d0d", "circle-stroke-width": ["case", [">", ["get", "n"], 1], 2.6, 1.6] } });
  map.addLayer({ id: "est-nome", type: "symbol", source: "est", minzoom: 12, layout: { "text-field": ["get", "nome"], "text-font": ["Noto Sans Bold"], "text-size": 12, "text-offset": [0.9, 0], "text-anchor": "left" },
    paint: { "text-color": "#0d0d0d", "text-halo-color": "#f6f7f5", "text-halo-width": 2 } });

  const top = d.distritos.features.filter((f) => f.properties.m2).sort((a, b) => b.properties.m2 - a.properties.m2).slice(0, 10);
  const max = top[0].properties.m2;
  const lista = document.getElementById("lista")!;
  let sel: string | null = null;
  const marcar = (id: string | null) => {
    if (sel) map.setFeatureState({ source: "dist", id: sel }, { sel: false });
    sel = id;
    if (id) map.setFeatureState({ source: "dist", id }, { sel: true });
    lista.querySelectorAll("li").forEach((li) => li.classList.toggle("ativo", li.dataset.id === id));
  };
  top.forEach((f, i) => {
    const li = document.createElement("li");
    li.dataset.id = f.properties.id;
    li.innerHTML = `<span class="n">${String(i + 1).padStart(2, "0")}</span><span>${f.properties.nome}</span><b>${f.properties.m2.toLocaleString("pt-BR")}</b><small style="transform:scaleX(${f.properties.m2 / max})"></small>`;
    li.onmouseenter = () => marcar(f.properties.id);
    li.onclick = () => map.flyTo({ center: f.properties.centro, zoom: 13, duration: 1400 });
    lista.append(li);
  });
  const dica = document.getElementById("dica")!;
  map.on("mousemove", "dist", (e) => {
    const p = e.features![0].properties as { id: string; nome: string; m2?: number };
    marcar(p.id);
    dica.hidden = false;
    dica.style.left = `${e.point.x + 420}px`;
    dica.style.top = `${e.point.y}px`;
    dica.innerHTML = `${p.nome}<b>${p.m2 ? reais(p.m2) : "sem dado"}</b>`;
  });
  map.on("mouseleave", "dist", () => { dica.hidden = true; marcar(null); });
});
