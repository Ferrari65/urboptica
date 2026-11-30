import type { Item } from "./resumo";

/** mesmas linhas do resumo, lado a lado; linhas diferentes ficam em destaque */
export function Comparar({ nomes, itens, onRemover }: { nomes: string[]; itens: Item[][]; onRemover: (i: number) => void }) {
  const ids = [...new Set(itens.flatMap((l) => l.map((i) => i.id)))];
  return (
    <article>
      <h2>Comparação</h2>
      <p className="sub">Linhas realçadas são onde os lugares diferem. ✓ segue o que você definiu como bom.</p>
      <div className="rolagem">
        <table className="comparacao">
          <thead>
            <tr>
              <th scope="col"><span className="sr">Assunto</span></th>
              {nomes.map((nome, i) => (
                <th scope="col" key={i}>
                  <span className="letra">{"ABCD"[i]}</span>
                  {nome}
                  <button type="button" onClick={() => onRemover(i)}>remover</button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ids.map((id) => {
              const linha = itens.map((l) => l.find((i) => i.id === id));
              const difere = new Set(linha.map((i) => i?.curto)).size > 1;
              return (
                <tr key={id} data-difere={difere}>
                  <th scope="row">{linha.find(Boolean)!.rotulo}</th>
                  {linha.map((i, k) => <td key={k} data-tom={i?.tom ?? "semdado"}>{i?.curto ?? "sem dado"}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="fonte">Ocorrências são registros por área de delegacia; área movimentada registra mais. Não há ranking de segurança.</p>
    </article>
  );
}
