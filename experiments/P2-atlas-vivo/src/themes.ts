export type ThemeId = "carta" | "ardosia" | "maquete";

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
  carta: {
    nome: "Carta", land: "#e8ece6", water: "#a6c5d2", green: "#c8dabc", road: "#ffffff", roadCase: "#cdd3cc",
    building: "#dbe0da", label: "#33405a", halo: "#eef1ed", limit: "#17233b", ramp: clara, pitch: 0,
  },
  ardosia: {
    nome: "Ardósia", land: "#1c2a38", water: "#0e1721", green: "#1f3736", road: "#3a5066", roadCase: "#223244",
    building: "#243445", label: "#c3d0dc", halo: "#16222f", limit: "#e6edf2",
    ramp: ["#3b4a82", "#2c78a8", "#33a9a6", "#93d38b", "#f4ee9c"], pitch: 0,
  },
  maquete: {
    nome: "Maquete", land: "#d9d9d5", water: "#c6d2d9", green: "#d7dfd1", road: "#fafaf8", roadCase: "#d2d2ce",
    building: "#ffffff", label: "#45464a", halo: "#f4f4f2", limit: "#1d1d1f", ramp: clara, pitch: 55,
  },
};
