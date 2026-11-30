/** Por que um lugar apareceu, em frases curtas. Só usa o que tem dado. */
import { criterios, servicos, type Lugar, type Pesos } from "./score.ts";

const aPe = (m: number) => `${Math.max(1, Math.round(m / 72))} min a pé`;
const um = { mercado: "Mercado", farmacia: "Farmácia", saude: "Saúde", escola: "Escola", parque: "Parque ou praça", academia: "Academia" };

export function motivos(lugar: Lugar, pesos: Pesos, quantos = 4): string[] {
  const frases: [peso: number, texto: string][] = [];
  if (lugar.minutos !== null) frases.push([10, `${lugar.minutos} min de transporte até seu destino`]);
  if (pesos.trilho && lugar.trilho?.[0] != null) frases.push([pesos.trilho, `Metrô ou trem a ${aPe(lugar.trilho[0])}`]);
  for (const s of servicos) {
    const metros = lugar.servicos?.[s][0];
    if (pesos[s] && metros != null) frases.push([pesos[s], `${um[s]} a ${aPe(metros)}`]);
  }
  if (pesos.registros && lugar.posicaoRegistros !== null && lugar.posicaoRegistros < 0.5) {
    frases.push([pesos.registros, `${criterios.registros.replace("Menos", "Menos que a maioria em")}`]);
  }
  return frases.sort((a, b) => b[0] - a[0]).slice(0, quantos).map(([, t]) => t);
}
