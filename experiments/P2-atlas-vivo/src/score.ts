/**
 * Nota de adequação de um hexágono aos pesos da pessoa. Funções puras, sem dependências.
 * Cada critério vira um valor de 0 a 1; a nota é a média ponderada, de 0 a 100.
 * Não mede se um lugar é bom ou seguro: mede o quanto combina com o que foi pedido.
 */
export const criterios = {
  tempo: "Tempo até o trabalho",
  trilho: "Metrô ou CPTM perto",
  mercado: "Mercados",
  farmacia: "Farmácias",
  saude: "Saúde",
  escola: "Escolas",
  parque: "Parques e praças",
  academia: "Academias",
  registros: "Menos ocorrências registradas",
} as const;
export type Criterio = keyof typeof criterios;
export type Pesos = Record<Criterio, number>;

// registros começa em 0: considerar crime é uma escolha explícita da pessoa
export const pesosIniciais: Pesos = {
  tempo: 3, trilho: 2, mercado: 2, farmacia: 1, saude: 1, escola: 1, parque: 1, academia: 0, registros: 0,
};

/** quantidade de locais a partir da qual ter mais não aumenta a nota */
export const suficiente = { mercado: 3, farmacia: 3, saude: 2, escola: 4, parque: 3, academia: 2 };

export interface Lugar {
  /** minutos até o trabalho; null se não há destino escolhido ou matriz */
  minutos: number | null;
  /** metros em linha reta até a estação de trilho mais próxima */
  metrosTrilho: number;
  servicos: Record<keyof typeof suficiente, number>;
  /** posição de 0 (menos registros) a 1 (mais registros) entre os hexágonos comparados */
  posicaoRegistros: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function valores(lugar: Lugar, maximo: number): Partial<Record<Criterio, number>> {
  const v: Partial<Record<Criterio, number>> = {
    trilho: clamp(1 - (lugar.metrosTrilho - 300) / 1700),
    registros: clamp(1 - lugar.posicaoRegistros),
  };
  if (lugar.minutos !== null) v.tempo = clamp(1 - (lugar.minutos - 10) / Math.max(1, maximo - 10));
  for (const k of Object.keys(suficiente) as (keyof typeof suficiente)[]) {
    v[k] = clamp(lugar.servicos[k] / suficiente[k]);
  }
  return v;
}

/** null quando o lugar passa do tempo máximo ou nenhum critério tem peso */
export function nota(lugar: Lugar, pesos: Pesos, maximo: number): number | null {
  if (lugar.minutos !== null && lugar.minutos > maximo) return null;
  let soma = 0;
  let total = 0;
  for (const [k, v] of Object.entries(valores(lugar, maximo)) as [Criterio, number][]) {
    soma += v * pesos[k];
    total += pesos[k];
  }
  return total ? Math.round((soma / total) * 100) : null;
}
