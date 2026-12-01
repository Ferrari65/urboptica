/** Tipos de lugar: cor, rótulo e desenho. Mapa, legenda e dossiê usam esta mesma tabela. */
export const categorias = {
  mercado: { nome: "Mercados", um: "Mercado", cor: "#c2410c", glifo: "M3 4h2l2.4 10h9.8l2-7H6.2M9 19.5h.01M16 19.5h.01" },
  farmacia: { nome: "Farmácias", um: "Farmácia", cor: "#047857", glifo: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" },
  saude: { nome: "Saúde", um: "Hospital ou clínica", cor: "#be123c", glifo: "M6 4v16M18 4v16M6 12h12" },
  escola: { nome: "Escolas", um: "Escola", cor: "#1d4ed8", glifo: "M2 9l10-5 10 5-10 5zM6 11.5V17c3 2.5 9 2.5 12 0v-5.5" },
  parque: { nome: "Parques e praças", um: "Parque ou praça", cor: "#4d7c0f", glifo: "M12 3l6 8h-3l4 6H5l4-6H6zM12 17v4" },
  academia: { nome: "Academias", um: "Academia", cor: "#7e22ce", glifo: "M4 8v8M7 6v12M17 6v12M20 8v8M7 12h10" },
} as const;

export type Categoria = keyof typeof categorias;
export const listaCategorias = Object.keys(categorias) as Categoria[];

/** marcador redondo com anel branco, desenhado em canvas para o mapa */
export function marcador(tipo: Categoria): ImageData {
  const size = 56;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d")!;
  // sombra dura deslocada, como impressão
  c.fillStyle = "rgba(13,13,13,.28)";
  c.fillRect(9, 9, 44, 44);
  c.fillStyle = categorias[tipo].cor;
  c.fillRect(4, 4, 44, 44);
  c.lineWidth = 3;
  c.strokeStyle = "#0d0d0d";
  c.strokeRect(4, 4, 44, 44);
  c.strokeStyle = "#fff";
  c.translate(12, 12);
  c.scale(28 / 24, 28 / 24);
  c.lineWidth = 2.2;
  c.lineCap = c.lineJoin = "round";
  c.stroke(new Path2D(categorias[tipo].glifo));
  return c.getImageData(0, 0, size, size);
}

export function Glifo({ tipo }: { tipo: Categoria }) {
  return (
    <span className="glifo" style={{ background: categorias[tipo].cor }} aria-hidden>
      <svg viewBox="0 0 24 24"><path d={categorias[tipo].glifo} /></svg>
    </span>
  );
}
