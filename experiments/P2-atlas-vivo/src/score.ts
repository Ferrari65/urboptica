/**
 * Nota de adequação de um hexágono aos pesos da pessoa. Funções puras, sem dependências.
 * Cada critério vira um valor contínuo de 0 a 1 (decaimento com o tempo a pé e retorno decrescente
 * para a quantidade); a nota é a média ponderada, de 0 a 100. Critério sem dado fica fora da média
 * e reduz a confiança. Não mede se um lugar é bom ou seguro: mede o quanto combina com o pedido.
 */
export const criterios = {
  tempo: "Tempo até seus destinos",
  trilho: "Metrô ou trem a pé",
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

export const servicos = ["mercado", "farmacia", "saude", "escola", "parque", "academia"] as const;
export type Servico = (typeof servicos)[number];

/** [metros a pé até o mais próximo ou null além de 2,5 km, quantos a até 1200 m] */
export type Acesso = [metros: number | null, quantos: number];

export interface Lugar {
  /** pior tempo entre os destinos marcados; null sem destino */
  minutos: number | null;
  trilho: Acesso | null;
  servicos: Record<Servico, Acesso> | null;
  /** posição de 0 (menos registros) a 1 (mais) entre os hexágonos comparados; null sem dado */
  posicaoRegistros: number | null;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));

/** vale 1 colado, 0,5 na meia-distância e tende a 0 */
export const decaimento = (metros: number | null, meia: number) => (metros === null ? 0 : 0.5 ** (metros / meia));

/** quantos tornam o ganho quase pleno: cada um a mais vale menos */
const escala: Record<Servico, number> = { mercado: 4, farmacia: 4, saude: 4, escola: 5, parque: 4, academia: 3 };

export function valores(lugar: Lugar, maximo: number): Partial<Record<Criterio, number>> {
  const v: Partial<Record<Criterio, number>> = {};
  if (lugar.minutos !== null) v.tempo = clamp(1 - lugar.minutos / (maximo * 1.25));
  if (lugar.trilho) v.trilho = decaimento(lugar.trilho[0], 900);
  if (lugar.servicos) {
    for (const s of servicos) {
      const [metros, quantos] = lugar.servicos[s];
      // 70% proximidade do mais perto, 30% variedade por perto
      v[s] = 0.7 * decaimento(metros, 600) + 0.3 * (1 - Math.exp(-quantos / escala[s]));
    }
  }
  if (lugar.posicaoRegistros !== null) v.registros = clamp(1 - lugar.posicaoRegistros);
  return v;
}

export interface Avaliacao {
  nota: number;
  /** parte do peso pedido que tinha dado, de 0 a 1 */
  confianca: number;
}

/** null quando passa do tempo máximo ou nenhum critério com peso tem dado */
export function avaliar(lugar: Lugar, pesos: Pesos, maximo: number): Avaliacao | null {
  if (lugar.minutos !== null && lugar.minutos > maximo) return null;
  const v = valores(lugar, maximo);
  let soma = 0;
  let comDado = 0;
  let pedido = 0;
  for (const k of Object.keys(criterios) as Criterio[]) {
    // sem destino marcado, o tempo não foi pedido
    if (k === "tempo" && lugar.minutos === null) continue;
    pedido += pesos[k];
    const valor = v[k];
    if (valor === undefined) continue;
    soma += valor * pesos[k];
    comDado += pesos[k];
  }
  return comDado ? { nota: (soma / comDado) * 100, confianca: comDado / pedido } : null;
}

/**
 * Sensibilidade: sorteia variações de até 50% em cada peso e conta em quantas delas cada lugar
 * continua entre os primeiros. Gerador com semente, para o resultado ser reproduzível.
 */
export function estabilidade(lugares: Lugar[], pesos: Pesos, maximo: number, topo = 20, rodadas = 60, semente = 7): number[] {
  let estado = semente;
  const sorteio = () => ((estado = (estado * 48271) % 2147483647) / 2147483647);
  const vezes = new Array<number>(lugares.length).fill(0);
  for (let r = 0; r < rodadas; r++) {
    const variados = Object.fromEntries(
      (Object.keys(pesos) as Criterio[]).map((k) => [k, pesos[k] * (0.5 + sorteio())]),
    ) as Pesos;
    lugares
      .map((l, i) => [avaliar(l, variados, maximo)?.nota ?? -1, i] as const)
      .sort((a, b) => b[0] - a[0] || a[1] - b[1])
      .slice(0, topo)
      .forEach(([nota, i]) => nota >= 0 && vezes[i]++);
  }
  return vezes.map((n) => n / rodadas);
}
