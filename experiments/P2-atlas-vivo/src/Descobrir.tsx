import { Aluguel } from "./Aluguel";
import type { Base, Descoberta } from "./recomendar";
import { criterios, type Criterio, type Pesos } from "./score";

interface Props {
  base: Base;
  pesos: Pesos;
  temDestino: boolean;
  sugeridas: Descoberta[];
  firmeza: Map<string, number>;
  onPesos: (p: Pesos) => void;
  onAbrir: (d: Descoberta) => void;
}

const niveis = ["não importa", "pouco", "importante", "essencial"];

function detalhe(d: Descoberta, k: Criterio): string {
  const l = d.lugar;
  if (k === "tempo") return `${l.minutos} min`;
  if (k === "trilho") return l.trilho?.[0] == null ? "além de 2,5 km" : `${Math.round(l.trilho[0] / 72)} min a pé`;
  if (k === "registros") {
    const p = l.posicaoRegistros!;
    return p < 1 / 3 ? "menos que a maioria" : p < 2 / 3 ? "na faixa do meio" : "mais que a maioria";
  }
  const [metros, quantos] = l.servicos![k];
  return metros === null ? "sem registro a 2,5 km" : `${Math.max(1, Math.round(metros / 72))} min a pé, ${quantos} por perto`;
}

export function Descobrir(p: Props) {
  const usados = (Object.keys(criterios) as Criterio[]).filter((k) => p.pesos[k] > 0);
  return (
    <article>
      <div className="destaque">
        <p>Ajuste</p>
        <h2>O que pesa na sua escolha</h2>
        <small>A nota mede o quanto cada área combina com você, não se ela é boa.</small>
      </div>

      {(Object.keys(criterios) as Criterio[])
        .filter((k) => k !== "tempo" || p.temDestino)
        .map((k) => (
          <label key={k} className="faixa">
            <span>{criterios[k]}<small>{niveis[p.pesos[k]]}</small></span>
            <input type="range" min={0} max={3} value={p.pesos[k]} aria-valuetext={niveis[p.pesos[k]]}
              onChange={(e) => p.onPesos({ ...p.pesos, [k]: Number(e.target.value) })} />
          </label>
        ))}

      <h3>Por que estas áreas</h3>
      <ol className="sugestoes">
        {p.sugeridas.slice(0, 6).map((d) => (
          <li key={d.h3}>
            <button type="button" onClick={() => p.onAbrir(d)}>
              <b className="pontos">{Math.round(d.nota)}</b>
              <span>
                <strong>Perto de {d.estacao}</strong>
                <small>
                  {(p.firmeza.get(d.h3) ?? 0) >= 0.8 ? "Muda pouco se você mexer nos pesos" : "Depende bastante dos pesos escolhidos"}
                  {d.confianca < 1 && `. Só ${Math.round(d.confianca * 100)}% do que você pediu tem dado`}
                </small>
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

      <details className="metodo">
        <summary>Como a nota é calculada</summary>
        <p>
          Cada item vira um valor de 0 a 1. Para serviços, 70% vem da distância a pé até o mais próximo (vale metade a
          600 m; metrô, a 900 m) e 30% da quantidade num raio de 1,2 km, com ganho cada vez menor. A nota é a média com
          os seus pesos. O que não tem dado fica fora da média, em vez de contar como zero. As distâncias partem do
          centro de cada área, então o seu endereço pode diferir.
        </p>
        <p>Ainda não entram: preço, árvores, alagamento, acessibilidade para cadeira de rodas.</p>
      </details>
      {!p.base.tempos && <p className="aviso">Tempo de deslocamento indisponível. Rode export_times.py.</p>}
      <Aluguel />
    </article>
  );
}
