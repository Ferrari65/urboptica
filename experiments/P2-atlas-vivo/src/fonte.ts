/**
 * Endereço de cada arquivo de dados. No site normal é /gen/...; no arquivo HTML único,
 * os dados vêm embutidos e este mapa os entrega como URLs locais.
 */
declare global {
  var __urbo: { arquivos: Record<string, string>; worker: string } | undefined;
}

export const arquivoUnico = () => globalThis.__urbo !== undefined;

// o que não coube no arquivo único responde como "não existe"
export const fonte = (nome: string) =>
  globalThis.__urbo ? (globalThis.__urbo.arquivos[nome] ?? "data:text/plain,") : `/gen/${nome}`;

/** a pessoa pediu menos movimento, no sistema ou no próprio site */
export const parado = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.parado === "sim";
