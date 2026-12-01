/**
 * Matriz de calor categoria × mês. A cor compara cada mês com os outros da MESMA linha,
 * para categorias pequenas não sumirem ao lado de furto; o número é sempre o real.
 */
import { intensidade } from "./calor.regras.ts";
import type { Seguranca } from "./seguranca";

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function Calor({ seg, marcado, onMes }: { seg: Seguranca; marcado: number | null; onMes: (indice: number) => void }) {
  const indices = seg.meses.map((_, i) => i).slice(-12);
  return (
    <div className="rolagem">
      <table className="calor">
        <caption className="sr">Registros por categoria e mês, últimos 12 meses</caption>
        <thead>
          <tr>
            <th scope="col">Categoria</th>
            {indices.map((i) => (
              <th key={i} scope="col" aria-current={marcado === i}>
                <button type="button" onClick={() => onMes(i)}>{MESES[seg.meses[i][1] - 1]}<small>{String(seg.meses[i][0]).slice(2)}</small></button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(seg.categorias).flatMap(([id, c]) => {
            const serie = seg.cidade[id]?.serie;
            if (!serie) return [];
            const linha = indices.map((i) => serie[i] ?? null);
            return [(
              <tr key={id}>
                <th scope="row">{c.nome}</th>
                {linha.map((v, k) => {
                  const f = intensidade(v, linha);
                  return (
                    <td key={indices[k]} data-sem={v === null} data-marcado={marcado === indices[k]}
                      style={f === null ? undefined : { background: `color-mix(in srgb, #ffb020 ${Math.round(f * 100)}%, #17233a)`, color: f > 0.55 ? "#1a1000" : "#eaf2ff" }}>
                      {v === null ? "—" : v.toLocaleString("pt-BR")}
                    </td>
                  );
                })}
              </tr>
            )];
          })}
        </tbody>
      </table>
    </div>
  );
}
