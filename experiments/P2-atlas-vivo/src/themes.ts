export type ThemeId = "pulso" | "claro" | "maquete" | "satelite" | "relevo";

export interface Theme {
  nome: string;
  land: string; water: string; green: string; road: string; roadCase: string; building: string;
  label: string; halo: string; limit: string;
  /** 5 classes ordenadas, usadas pelo mapa e pela legenda */
  ramp: [string, string, string, string, string];
  /** escala da nota, do que menos combina ao que mais combina */
  nota: [string, string, string, string, string];
  pitch: number;
  /** imagem de satélite no lugar do desenho */
  imagem?: boolean;
  /** exagero do relevo; 0 sem relevo */
  relevo?: number;
}

const neon: Theme["ramp"] = ["#3b2f7f", "#2563b8", "#0fa3b1", "#3ddc97", "#d9ff5c"];
const clara: Theme["ramp"] = ["#efe58a", "#8fcd8c", "#2fa0ac", "#23609f", "#2a1f6b"];

const foto = {
  land: "#101418", water: "#0a1a2a", green: "#18241a", road: "#ffffff", roadCase: "#222222", building: "#d8d4cc",
  label: "#ffffff", halo: "#0b0f14", limit: "#7ee7ff", ramp: neon, nota: neon, imagem: true,
};

export const themes: Record<ThemeId, Theme> = {
  satelite: { nome: "Satélite", ...foto, pitch: 0 },
  relevo: { nome: "Satélite 3D", ...foto, pitch: 62, relevo: 1.4 },
  pulso: {
    nome: "Noite", land: "#0c1117", water: "#101c2a", green: "#111a17", road: "#222c38", roadCase: "#161d26",
    building: "#101c36", label: "#9fb6d9", halo: "#060b16", limit: "#5ce1ff", ramp: neon, nota: neon, pitch: 48,
  },
  claro: {
    nome: "Claro", land: "#f1f1ee", water: "#bfd8e6", green: "#d6e6c8", road: "#ffffff", roadCase: "#d7d7d2",
    building: "#e3e3de", label: "#3a3a38", halo: "#ffffff", limit: "#111111", ramp: clara,
    nota: ["#f6f1c9", "#d5e59a", "#86bf6a", "#2f8f4e", "#14532d"], pitch: 0,
  },
  maquete: {
    nome: "Maquete", land: "#dededa", water: "#c6d6df", green: "#d7e0cf", road: "#fbfbf9", roadCase: "#d2d2ce",
    building: "#ffffff", label: "#45464a", halo: "#ffffff", limit: "#111111", ramp: clara,
    nota: ["#f6f1c9", "#d5e59a", "#86bf6a", "#2f8f4e", "#14532d"], pitch: 55,
  },
};
