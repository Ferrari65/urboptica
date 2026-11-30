import { useState } from "react";
import { familias, mes, type Familia, type Meta } from "./data";

/** Série mensal da cidade inteira. Não move o mapa: a cobertura de coordenadas muda entre anos. */
export function Dock({ meta, familia }: { meta: Meta; familia: Familia }) {
  const serie = meta.serie[familia];
  const [sel, setSel] = useState<number | null>(null);
  const index = Math.min(sel ?? serie.length - 1, serie.length - 1);
  const [ano, m, n] = serie[index];
  const anterior = serie.find(([a, mm]) => a === ano - 1 && mm === m)?.[2];
  const variacao = anterior ? ((n - anterior) / anterior) * 100 : null;
  const max = Math.max(...serie.map((s) => s[2]));

  return (
    <section className="dock vidro" aria-label="Série mensal na cidade">
      <div className="dock-topo">
        <strong>{mes([ano, m])}</strong>
        <span className="dock-valor">{n.toLocaleString("pt-BR")}</span>
        <span className="sub">{familias[familia].toLowerCase()} na cidade inteira</span>
        {variacao !== null && (
          <span className="sub">
            {variacao > 0 ? "+" : ""}
            {variacao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}% sobre o mesmo mês de {ano - 1}
          </span>
        )}
      </div>
      <div className="barras">
        {serie.map(([a, mm, v], i) => (
          <button
            key={`${a}-${mm}`}
            type="button"
            aria-pressed={i === index}
            aria-label={`${mes([a, mm])}: ${v}`}
            onClick={() => setSel(i)}
          >
            <i style={{ height: `${(v / max) * 100}%` }} />
            {mm === 1 && <small>{a}</small>}
          </button>
        ))}
      </div>
    </section>
  );
}
