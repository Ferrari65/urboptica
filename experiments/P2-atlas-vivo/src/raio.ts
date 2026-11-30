/** Locais dentro de um raio em linha reta. */
import { metros } from "./geo.ts";

export type Local = [tipo: string, lng: number, lat: number, nome: string, horario?: string];

export const tiposRaio: Record<string, [nome: string, cor: string]> = {
  mercado: ["Supermercados", "#ff8a3d"], farmacia: ["Farmácias", "#2ee6a6"], hospital: ["Hospitais", "#ff4d6d"],
  ubs: ["UBS", "#ff9ecb"], clinica: ["Clínicas", "#e879f9"], escola: ["Escolas", "#4da3ff"],
  universidade: ["Universidades", "#9d7bff"], academia: ["Academias", "#c084fc"], restaurante: ["Restaurantes", "#ffd23f"],
  cafe: ["Cafeterias", "#d9a066"], banco: ["Bancos", "#9fb6d9"], parque: ["Parques", "#8ce04a"],
  praca: ["Praças", "#4ade80"], metro: ["Estações de trilho", "#ffffff"], onibus: ["Pontos de ônibus", "#5ce1ff"],
};

export interface NoRaio { local: Local; metros: number }

export function dentroDoRaio(locais: Local[], centro: [number, number], raio: number): NoRaio[] {
  // descarte rápido por caixa antes da distância
  const dLat = raio / 111_320;
  const dLng = dLat / Math.cos((centro[1] * Math.PI) / 180);
  const dentro: NoRaio[] = [];
  for (const local of locais) {
    if (Math.abs(local[2] - centro[1]) > dLat || Math.abs(local[1] - centro[0]) > dLng) continue;
    const d = metros(centro, [local[1], local[2]]);
    if (d <= raio) dentro.push({ local, metros: d });
  }
  return dentro.sort((a, b) => a.metros - b.metros);
}
