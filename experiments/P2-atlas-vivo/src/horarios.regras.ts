const limpo = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** formas comparáveis de um nome de estação: o nome inteiro e cada trecho separado por hífen ou travessão */
export function chaves(nome: string): string[] {
  const trechos = nome.replace(/\(.*?\)/g, "").split(/\s*[–-]\s*/).map(limpo).filter(Boolean);
  return [...new Set([limpo(nome), ...trechos])];
}

/** primeiro trecho do nome, sem acento, pontuação nem caixa: "Jardim São Paulo – Ayrton Senna" vira "jardim sao paulo" */
export const chaveEstacao = (nome: string) => chaves(nome)[1] ?? chaves(nome)[0];
