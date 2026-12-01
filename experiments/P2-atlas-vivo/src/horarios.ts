/**
 * Horário oficial de abertura e fechamento das estações do Metrô (Linhas 1, 2, 3 e 15),
 * transcrito de metro.sp.gov.br/sua-viagem/horarios em 01/12/2026. O GTFS da SPTrans só traz a
 * janela de partida no terminal, por isso não serve para dizer quando a estação abre.
 */
import tabela from "./horarios_metro.csv?raw";
import { chaves } from "./horarios.regras.ts";

export const FONTE_HORARIOS = "Metrô de São Paulo, tabela de horários por estação, consultada em 01/12/2026";

const LINHAS: Record<string, string> = { "METRÔ L1": "1", "METRÔ L2": "2", "METRÔ L3": "3", "METRÔ 15": "15" };

const porLinha = new Map<string, string>();
for (const l of tabela.trim().split(/\r?\n/).slice(1)) {
  const [linha, estacao, horario] = l.split(";");
  for (const c of chaves(estacao)) porLinha.set(`${linha}|${c}`, horario);
}

/** null quando a linha não é do Metrô ou a estação não está na tabela oficial */
export function horarioOficial(linhaGtfs: string, estacaoGtfs: string): string | null {
  const linha = LINHAS[linhaGtfs];
  if (!linha) return null;
  for (const c of chaves(estacaoGtfs)) {
    const h = porLinha.get(`${linha}|${c}`);
    if (h) return h;
  }
  return null;
}

export const temTabelaOficial = (linhaGtfs: string) => linhaGtfs in LINHAS;
