/** Cálculos do painel de segurança. Funções puras. Registros não são vítimas nem medida de risco. */
export interface Valores { atual: number | null; anterior: number | null; serie: number[] | null }
export interface Seguranca {
  meses: [ano: number, mes: number][];
  categorias: Record<string, { nome: string; sensivel: boolean }>;
  cidade: Record<string, {
    serie: (number | null)[]; atual: number; anterior: number; dias: number[] | null; faixas: number[] | null;
  }>;
  areas: Record<string, Record<string, Valores>>;
  semPoligono: { circunscricoes: number; registros_pct: number };
}

/** janela de `tamanho` meses terminando no índice `fim` */
export interface Periodo { fim: number; tamanho: number }

export interface Total {
  atual: number;
  /** mesmos meses do ano anterior; null se a base não alcança */
  anterior: number | null;
  /** categorias que não puderam entrar (omitidas por privacidade ou sem série) */
  fora: string[];
}

const soma = (v: (number | null)[], de: number, ate: number) => {
  let total = 0;
  for (let i = de; i <= ate; i++) {
    const x = v[i];
    if (x === null) return null;
    total += x;
  }
  return total;
};

export function totalizar(dados: Seguranca, area: string | null, categorias: string[], p: Periodo): Total {
  const padrao = p.fim === dados.meses.length - 1 && p.tamanho === 12;
  const inicio = p.fim - p.tamanho + 1;
  let atual = 0;
  let anterior: number | null = inicio - 12 >= 0 ? 0 : null;
  const fora: string[] = [];
  for (const c of categorias) {
    const v = area === null ? dados.cidade[c] : dados.areas[area]?.[c];
    let a: number | null = null;
    let b: number | null = null;
    if (v?.serie) {
      a = soma(v.serie, inicio, p.fim);
      b = inicio - 12 >= 0 ? soma(v.serie, inicio - 12, p.fim - 12) : null;
    }
    // sensíveis só têm o total dos últimos 12 meses
    if (a === null && padrao && v) {
      a = v.atual;
      b = v.anterior;
    }
    if (a === null) {
      fora.push(c);
      continue;
    }
    atual += a;
    anterior = anterior === null || b === null ? null : anterior + b;
  }
  return { atual, anterior, fora };
}

/** null quando não há base de comparação ou ela é pequena demais para um percentual */
export function variacao(atual: number, anterior: number | null): number | null {
  return anterior === null || anterior < 20 ? null : ((atual - anterior) / anterior) * 100;
}

/** por 100 mil moradores; null em áreas com poucos moradores */
export function taxa(total: number, moradores: number | null): number | null {
  return moradores === null || moradores < 10_000 ? null : (total / moradores) * 100_000;
}

export function serieSomada(dados: Seguranca, area: string | null, categorias: string[]): (number | null)[] {
  const series = categorias.map((c) => (area === null ? dados.cidade[c]?.serie : dados.areas[area]?.[c]?.serie));
  return dados.meses.map((_, i) => {
    const valores = series.map((s) => s?.[i]).filter((v): v is number => typeof v === "number");
    return valores.length ? valores.reduce((a, b) => a + b, 0) : null;
  });
}

/** quatro cortes por quintil, sempre crescentes */
export function cortes(valores: number[]): number[] {
  const ordem = [...valores].sort((a, b) => a - b);
  const c = [0.2, 0.4, 0.6, 0.8].map((q) => Math.round(ordem[Math.floor(ordem.length * q)] ?? 0));
  return c.map((v, i) => Math.max(v, (c[0] ?? 0) + i));
}
