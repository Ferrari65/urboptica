/** Como chegar: um desenho animado por meio de transporte, com o que se sabe de cada um. */
const traco = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const desenhos = {
  pe: (
    <svg viewBox="0 0 32 32" {...traco} className="anda">
      <circle cx="17" cy="6" r="3" />
      <path d="M16 11l-2 8" />
      <path className="perna-a" d="M14 19l-4 9" />
      <path className="perna-b" d="M14 19l6 4 1 6" />
      <path className="braco" d="M16 12l6 5M15 13l-5 3" />
    </svg>
  ),
  onibus: (
    <svg viewBox="0 0 32 32" {...traco} className="roda">
      <g className="corpo">
        <rect x="5" y="6" width="22" height="18" rx="4" />
        <path d="M5 15h22M16 6v9" />
        <circle cx="10" cy="20" r="1" />
        <circle cx="22" cy="20" r="1" />
      </g>
      <path d="M9 27v-2M23 27v-2" />
      <path className="chao" d="M2 29h28" strokeDasharray="4 4" />
    </svg>
  ),
  metro: (
    <svg viewBox="0 0 32 32" {...traco} className="trilha">
      <g className="corpo">
        <rect x="7" y="4" width="18" height="20" rx="7" />
        <path d="M7 14h18" />
        <circle cx="12" cy="19" r="1.2" />
        <circle cx="20" cy="19" r="1.2" />
      </g>
      <path d="M11 24l-4 6M21 24l4 6" />
      <path className="chao" d="M10 28h12" strokeDasharray="3 3" />
    </svg>
  ),
  carro: (
    <svg viewBox="0 0 32 32" {...traco} className="roda">
      <g className="corpo">
        <path d="M4 21v-5l3-7h18l3 7v5z" />
        <path d="M4 16h24" />
      </g>
      <circle cx="9" cy="24" r="2.5" />
      <circle cx="23" cy="24" r="2.5" />
      <path className="chao" d="M2 29h28" strokeDasharray="4 4" />
    </svg>
  ),
};

export interface Meio { id: keyof typeof desenhos; nome: string; valor: string; nota: string }

export function Transporte({ meios }: { meios: Meio[] }) {
  return (
    <ul className="meios" aria-label="Como chegar e sair">
      {meios.map((m) => (
        <li key={m.id} data-sem={m.valor === "sem dado"}>
          <span aria-hidden>{desenhos[m.id]}</span>
          <small>{m.nome}</small>
          <b>{m.valor}</b>
          <small>{m.nota}</small>
        </li>
      ))}
    </ul>
  );
}
