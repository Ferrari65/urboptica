import { Aluguel } from "./Aluguel";
import { distancia } from "./data";
import { sugestoes, type Base, type Descoberta } from "./recomendar";
import { criterios, type Criterio, type Pesos } from "./score";

interface Props {
  base: Base;
  pesos: Pesos;
  maximo: number;
  trabalho: string | null;
  escolhendo: boolean;
  resultados: Descoberta[];
  onPesos: (p: Pesos) => void;
  onMaximo: (m: number) => void;
  onEscolher: () => void;
  onAbrir: (d: Descoberta) => void;
}

const niveis = ["não importa", "pouco", "importante", "essencial"];

function detalhe(d: Descoberta, k: Criterio): string {
  const l = d.lugar;
  if (k === "tempo") return l.minutos === null ? "" : `${l.minutos} min`;
  if (k === "trilho") return `${distancia(l.metrosTrilho)} em linha reta`;
  if (k === "registros") return l.posicaoRegistros < 1 / 3 ? "menos que a maioria" : l.posicaoRegistros < 2 / 3 ? "na faixa do meio" : "mais que a maioria";
  return `${l.servicos[k]} perto`;
}

export function Descobrir(p: Props) {
  const usados = (Object.keys(criterios) as Criterio[]).filter((k) => p.pesos[k] > 0);
  const lista = sugestoes(p.resultados);
  const empatados = p.resultados.filter((r) => r.nota === p.resultados[0]?.nota).length;
  return (
    <article>
      <div className="destaque">
        <p>Descobrir</p>
        <h2>Onde faz sentido morar para você</h2>
        <small>Você define o que importa. A nota mostra o quanto cada lugar combina com isso.</small>
      </div>
      <p className="aviso">A nota do mapa ainda não considera preço. O aluguel abaixo é só referência, por bairro.</p>
      <Aluguel />

      <h3>Seu trabalho</h3>
      {p.base.tempos ? (
        <>
          <button type="button" className="acao" aria-pressed={p.escolhendo} onClick={p.onEscolher}>
            {p.escolhendo ? "Clique no mapa" : p.trabalho ? "Trocar o local" : "Marcar no mapa"}
          </button>
          {p.trabalho && (
            <label className="faixa">
              <span>Até <b>{p.maximo} min</b> de transporte público</span>
              <input type="range" min={15} max={60} step={5} value={p.maximo} onChange={(e) => p.onMaximo(Number(e.target.value))} />
            </label>
          )}
        </>
      ) : (
        <p className="sub">O tempo de deslocamento ainda está sendo calculado. Os outros critérios já funcionam.</p>
      )}

      <h3>O que importa</h3>
      {(Object.keys(criterios) as Criterio[])
        .filter((k) => k !== "tempo" || p.trabalho)
        .map((k) => (
          <label key={k} className="faixa">
            <span>{criterios[k]}<small>{niveis[p.pesos[k]]}</small></span>
            <input type="range" min={0} max={3} value={p.pesos[k]} aria-valuetext={niveis[p.pesos[k]]}
              onChange={(e) => p.onPesos({ ...p.pesos, [k]: Number(e.target.value) })} />
          </label>
        ))}

      <h3>Combinam mais com você</h3>
      {empatados > 1 && (
        <p className="sub">
          {empatados} áreas empatam com nota {p.resultados[0].nota}. A ordem entre elas é por {p.trabalho ? "tempo até o trabalho e " : ""}distância ao trilho. Dê pesos diferentes para separá-las.
        </p>
      )}
      {!lista.length && <p className="sub">Nenhum lugar atende. Aumente o tempo máximo ou dê peso a algum critério.</p>}
      <ol className="sugestoes">
        {lista.map((d) => (
          <li key={d.h3}>
            <button type="button" onClick={() => p.onAbrir(d)}>
              <b className="pontos">{d.nota}</b>
              <span>
                <strong>Perto de {d.estacao}</strong>
                {usados.filter((k) => d.valores[k] !== undefined).map((k) => (
                  <span key={k} className="item">
                    <i style={{ width: `${(d.valores[k] ?? 0) * 100}%` }} />
                    <em>{criterios[k]}: {detalhe(d, k)}</em>
                  </span>
                ))}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="fonte">
        Serviços e parques: OpenStreetMap, em um raio aproximado de 1 km, e o mapa pode estar incompleto. Tempo: R5 com
        horários programados, partidas entre 8h e 8h30 de um dia útil. Ocorrências: SSP-SP, 12 meses; áreas de maior
        circulação registram mais. A nota não diz se um lugar é seguro.
      </p>
    </article>
  );
}
