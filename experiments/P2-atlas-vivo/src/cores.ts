/**
 * Escala ordenada de amarelo a violeta: muda de tom e de claridade, para classes vizinhas não se
 * confundirem (inclusive em daltonismo). "Mais alto" é o extremo que mais contrasta com o fundo.
 */
export const rampaEscura = ["#3d2c8d", "#8a2da5", "#d23f77", "#f58634", "#ffe45c"];
export const rampaClara = ["#fbe38e", "#8fd08f", "#26a3a8", "#2f63a8", "#2a1a5e"];
export const fundoClaro = (tema: string) => tema === "claro" || tema === "maquete";
export const rampa = (tema: string) => (fundoClaro(tema) ? rampaClara : rampaEscura);
export const inundacao = (tema: string) => {
  // água em tons frios, três classes bem separadas
  return fundoClaro(tema) ? { Baixa: "#7fd0e0", "Média": "#2f7fc1", Alta: "#2a1a5e" } : { Baixa: "#1f6f8f", "Média": "#3aa7d8", Alta: "#d6f4ff" };
};
