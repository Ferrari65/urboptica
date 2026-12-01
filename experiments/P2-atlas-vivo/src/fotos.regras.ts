/**
 * Quais fotos servem para mostrar um lugar. Ato político, retrato, pessoa, evento ou busto não
 * representam o bairro. A capa exige que o título da foto fale de rua, praça, parque ou edifício;
 * sem isso, é melhor não ter capa. A galeria é mais aberta, com data e autor.
 */
const FORA = /protest|manifest|demonstrat|\bato\b|greve|strike|rall|campanha|elei|election|comíci|portrait|retrato|selfie|politician|police|polícia|acidente|incêndio|fire\b|funeral|logo|map of|mapa|document|cartaz|sign\b|\bpeople\b|\bmen\b|\bwomen\b|pessoa|escritor|writer|autor |livro|book|lançamento|busto|\bbust\b|est[áa]tua|statue|show\b|concert|festa|party|evento/i;
const RUA = /pra[çc]a|\brua\b|avenida|\bav\b|vista|\bview\b|skyline|street|square|building|edif[íi]cio|fachada|facade|parque|\bpark\b|igreja|church|catedral|museu|museum|teatro|theat|mercado|largo|viaduto|jardim|panoram/i;
const DENTRO = /esta[çc][ãa]o|station|metr[ôo]|plataforma|platform|interior|trem|train|cptm/i;

/**
 * null = não usar; 2 ou mais pode ser capa; maior é melhor.
 * `titulo` decide o que a foto mostra; `resto` (categorias e descrição) só serve para excluir.
 */
export function pontuar(titulo: string, resto = ""): number | null {
  if (FORA.test(titulo) || FORA.test(resto)) return null;
  return (RUA.test(titulo) ? 2 : 0) - (DENTRO.test(titulo) ? 2 : 0);
}
