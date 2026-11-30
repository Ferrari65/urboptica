export type ThemeId = "noite" | "carta" | "maquete";

export interface Theme {
  nome: string;
  land: string; water: string; green: string; road: string; roadCase: string; building: string;
  label: string; halo: string; limit: string;
  /** 5 classes ordenadas, usadas pelo mapa e pela legenda */
  ramp: [string, string, string, string, string];
  pitch: number;
}

const clara: Theme["ramp"] = ["#efe58a", "#8fcd8c", "#2fa0ac", "#23609f", "#2a1f6b"];

export const themes: Record<ThemeId, Theme> = {
  noite: {
    nome: "Noite", land: "#111a36", water: "#0a1127", green: "#142a38", road: "#2b3a66", roadCase: "#1b274a",
    building: "#1a2548", label: "#c7d3f2", halo: "#0d1530", limit: "#e8eeff",
    ramp: ["#4a3f9f", "#2f74c0", "#22b0b8", "#8bdc86", "#f9ee8f"], pitch: 0,
  },
  carta: {
    nome: "Carta", land: "#e8ece6", water: "#a6c5d2", green: "#c8dabc", road: "#ffffff", roadCase: "#cdd3cc",
    building: "#dbe0da", label: "#33405a", halo: "#eef1ed", limit: "#17233b", ramp: clara, pitch: 0,
  },
  maquete: {
    nome: "Maquete", land: "#d9d9d5", water: "#c6d2d9", green: "#d7dfd1", road: "#fafaf8", roadCase: "#d2d2ce",
    building: "#ffffff", label: "#45464a", halo: "#f4f4f2", limit: "#1d1d1f", ramp: clara, pitch: 55,
  },
};
