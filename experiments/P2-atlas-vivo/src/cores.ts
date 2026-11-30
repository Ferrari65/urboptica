/** Escala de um só tom. O extremo "mais alto" é sempre o que mais contrasta com o fundo. */
export const rampaEscura = ["#256abf", "#3987e5", "#6da7ec", "#9ec5f4", "#cde2fb"];
export const rampaClara = ["#6da7ec", "#3987e5", "#256abf", "#184f95", "#0d366b"];
export const fundoClaro = (tema: string) => tema === "claro" || tema === "maquete";
export const rampa = (tema: string) => (fundoClaro(tema) ? rampaClara : rampaEscura);
export const inundacao = (tema: string) => {
  const r = rampa(tema);
  return { Baixa: r[0], "Média": r[2], Alta: r[4] };
};
