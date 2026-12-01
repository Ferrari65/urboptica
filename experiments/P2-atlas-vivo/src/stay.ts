/**
 * Onde se hospedar: soma ponderada explicável. Cada critério vira um valor de 0 a 1 com limite fixo,
 * para a nota de uma região não mudar só porque outra entrou na lista. Critério sem dado sai da média.
 * Não há preço: nenhuma fonte autorizada de diárias está integrada.
 */
export interface Candidata {
  id: string;
  nome: string;
  ponto: [number, number];
  /** minutos de transporte público até cada lugar do roteiro; null = mais de 60 */
  tempos: (number | null)[];
  hoteis: number;
  comida: number;
  /** 0 = menos furtos e roubos registrados, 1 = mais; null sem dado */
  posicaoRegistros: number | null;
  inundacao: boolean;
}

export const criteriosStay = {
  acesso: "Tempo até o roteiro",
  pior: "Nenhum lugar muito longe",
  hoteis: "Opções de hospedagem",
  comida: "Restaurantes e cafés",
  registros: "Menos furtos e roubos registrados",
} as const;
export type CriterioStay = keyof typeof criteriosStay;
export type PesosStay = Record<CriterioStay, number>;
export const pesosStay: PesosStay = { acesso: 5, pior: 2, hoteis: 2, comida: 1, registros: 0 };

export interface Filtros { foraDeInundacao: boolean; soComHospedagem: boolean; maximo: number }

export interface Resultado extends Candidata {
  nota: number;
  confianca: number;
  media: number | null;
  pior: number | null;
  alcancados: number;
  /** pontos que cada critério somou à nota */
  parcelas: Partial<Record<CriterioStay, number>>;
}

/** minutos usados quando o destino passa do alcance da matriz */
const SEM_ALCANCE = 75;
const entre = (v: number) => Math.max(0, Math.min(1, v));

function valores(c: Candidata, maximo: number): Partial<Record<CriterioStay, number>> {
  const v: Partial<Record<CriterioStay, number>> = {
    hoteis: 1 - Math.exp(-c.hoteis / 6),
    comida: 1 - Math.exp(-c.comida / 25),
  };
  if (c.tempos.length) {
    const t = c.tempos.map((m) => m ?? SEM_ALCANCE);
    v.acesso = entre(1 - t.reduce((a, b) => a + b, 0) / t.length / SEM_ALCANCE);
    v.pior = entre(1 - Math.max(...t) / Math.max(maximo * 1.25, 1));
  }
  if (c.posicaoRegistros !== null) v.registros = entre(1 - c.posicaoRegistros);
  return v;
}

export function classificar(lista: Candidata[], pesos: PesosStay, filtros: Filtros): Resultado[] {
  return lista
    .filter((c) => !(filtros.foraDeInundacao && c.inundacao) && !(filtros.soComHospedagem && c.hoteis === 0))
    .map((c): Resultado => {
      const v = valores(c, filtros.maximo);
      const pedidos = (Object.keys(pesos) as CriterioStay[]).filter((k) => pesos[k] > 0 && (c.tempos.length || (k !== "acesso" && k !== "pior")));
      const comDado = pedidos.filter((k) => v[k] !== undefined);
      const soma = comDado.reduce((s, k) => s + pesos[k], 0) || 1;
      const parcelas = Object.fromEntries(comDado.map((k) => [k, (v[k]! * pesos[k] * 100) / soma])) as Resultado["parcelas"];
      const validos = c.tempos.filter((m): m is number => m !== null);
      return {
        ...c,
        parcelas,
        nota: Object.values(parcelas).reduce((a, b) => a + b, 0),
        confianca: soma / (pedidos.reduce((s, k) => s + pesos[k], 0) || 1),
        media: c.tempos.length ? c.tempos.reduce<number>((a, m) => a + (m ?? SEM_ALCANCE), 0) / c.tempos.length : null,
        pior: validos.length === c.tempos.length && validos.length ? Math.max(...validos) : null,
        alcancados: validos.length,
      };
    })
    .sort((a, b) => b.nota - a.nota || a.id.localeCompare(b.id));
}

/** em que fração das variações de peso (até 50%) cada região continua entre as primeiras */
export function estabilidadeStay(lista: Candidata[], pesos: PesosStay, filtros: Filtros, topo = 8, rodadas = 60): Map<string, number> {
  let estado = 11;
  const sorteio = () => ((estado = (estado * 48271) % 2147483647) / 2147483647);
  const vezes = new Map<string, number>(lista.map((c) => [c.id, 0]));
  for (let r = 0; r < rodadas; r++) {
    const p = Object.fromEntries(Object.entries(pesos).map(([k, v]) => [k, v * (0.5 + sorteio())])) as PesosStay;
    for (const x of classificar(lista, p, filtros).slice(0, topo)) vezes.set(x.id, vezes.get(x.id)! + 1);
  }
  return new Map([...vezes].map(([id, n]) => [id, n / rodadas]));
}

/** pontos que ninguém supera nos dois eixos: x menor é melhor, y maior é melhor */
export function fronteira(pontos: { id: string; x: number; y: number }[]): Set<string> {
  return new Set(pontos
    .filter((p) => !pontos.some((q) => q.x <= p.x && q.y >= p.y && (q.x < p.x || q.y > p.y)))
    .map((p) => p.id));
}
