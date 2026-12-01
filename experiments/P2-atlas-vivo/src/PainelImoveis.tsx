import { Numero } from "./Numero";
import { useEffect } from "react";
import { metricas, mudanca, texto, valor, type Distrito, type Metrica, type Serie } from "./imoveis";

interface Props {
  cidade: Serie;
  ultimo: string;
  distritos: Distrito[];
  ano: string;
  metrica: Metrica;
  selecionados: string[];
  tocando: boolean;
  onTocando: (t: boolean) => void;
  onAno: (a: string) => void;
  onMetrica: (m: Metrica) => void;
  onLimpar: () => void;
}

const pct = (v: number | null) => (v === null ? "sem base" : `${v > 0 ? "▲ +" : "▼ "}${v.toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%`);

export function PainelImoveis(p: Props) {
  const anos = Object.keys(p.cidade).sort();
  const { tocando, onTocando: setTocando } = p;
  const escolhidos = p.selecionados.map((id) => p.distritos.find((d) => d.id === id)!).filter(Boolean);
  const foco = escolhidos[0];
  const serie = foco?.anos ?? p.cidade;
  const atual = valor(serie, p.ano, p.metrica);
  const max = Math.max(...anos.map((a) => valor(serie, a, p.metrica) ?? 0), 1);
  const parcial = p.ano === anos.at(-1);

  // linha do tempo: o mapa muda de ano a cada passo
  useEffect(() => {
    if (!tocando) return;
    const i = anos.indexOf(p.ano);
    if (i === anos.length - 1) {
      setTocando(false);
      return;
    }
    const t = setTimeout(() => p.onAno(anos[i + 1]), 900);
    return () => clearTimeout(t);
  }, [tocando, p.ano]);

  const real = mudanca(serie, p.ano, "corrigido");
  const frase = atual === null
    ? "Há poucas vendas para calcular este ano."
    : p.metrica === "vendas"
      ? `Foram ${atual.toLocaleString("pt-BR")} imóveis residenciais vendidos${parcial ? " até agora" : ""}.`
      : `Metade das vendas saiu abaixo de ${texto(atual, p.metrica)} por m². Descontada a inflação, ${
        real === null ? "não há base de cinco anos atrás" : Math.abs(real) < 3 ? "o preço ficou estável em cinco anos" : `o preço ${real > 0 ? "subiu" : "caiu"} ${Math.abs(real).toFixed(0)}% em cinco anos`}.`;

  return (
    <article>
      <div className="destaque">
        <p>Vendas de imóveis (ITBI)</p>
        <h2>{foco?.nome ?? "Cidade inteira"}</h2>
        <strong>{atual === null ? "sem dado" : <Numero valor={atual} prefixo={metricas[p.metrica].prefixo} />}</strong>
        <small>{metricas[p.metrica].nome.toLowerCase()} em {p.ano}{parcial ? `, até ${p.ultimo}` : ""}</small>
      </div>
      <p className="leitura">{frase}</p>

      <div className="filtros">
        <label>Mostrar
          <select value={p.metrica} onChange={(e) => p.onMetrica(e.target.value as Metrica)}>
            {(Object.keys(metricas) as Metrica[]).map((m) => <option key={m} value={m}>{metricas[m].nome}</option>)}
          </select>
        </label>
      </div>
      <div className="tempo">
        <button type="button" className="expandir" onClick={() => {
          if (!tocando) p.onAno(anos[0]);
          setTocando(!tocando);
        }}>{tocando ? "Pausar" : "▶ Animar os anos"}</button>
        <b>{p.ano}</b>
        <input type="range" aria-label="Ano" min={0} max={anos.length - 1} value={anos.indexOf(p.ano)}
          onChange={(e) => { setTocando(false); p.onAno(anos[Number(e.target.value)]); }} />
      </div>

      <figure className="grafico">
        <figcaption>{foco?.nome ?? "Cidade"}, {anos[0]} a {anos.at(-1)}</figcaption>
        <div className="barras">
          {anos.map((a) => (
            <button key={a} type="button" aria-pressed={a === p.ano} title={`${a}: ${valor(serie, a, p.metrica) ?? "sem dado"}`}
              aria-label={`${a}: ${valor(serie, a, p.metrica) ?? "sem dado"}`} onClick={() => p.onAno(a)}>
              <i style={{ height: `${((valor(serie, a, p.metrica) ?? 0) / max) * 100}%` }} />
              {(Number(a) % 5 === 0 || a === p.ano) && <small>{a.slice(2)}</small>}
            </button>
          ))}
        </div>
      </figure>

      <h3>Comparação</h3>
      <p className="sub">Clique em até três distritos no mapa. {escolhidos.length > 0 && <button type="button" className="ajustar" onClick={p.onLimpar}>Limpar</button>}</p>
      <table>
        <thead><tr><th scope="col">Lugar</th><th scope="col">{p.ano}</th><th scope="col">{p.metrica === "m2" ? "5 anos, sem descontar inflação" : "5 anos"}</th><th scope="col">Vendas</th></tr></thead>
        <tbody>
          {[...escolhidos.map((d) => ({ nome: d.nome, s: d.anos })), { nome: "Cidade", s: p.cidade }].map(({ nome, s }) => {
            const v = valor(s, p.ano, p.metrica);
            return (
              <tr key={nome}>
                <th scope="row">{nome}</th>
                <td>{v === null ? "—" : texto(v, p.metrica)}</td>
                <td>{pct(mudanca(s, p.ano, p.metrica === "m2" ? "m2" : p.metrica))}</td>
                <td>{valor(s, p.ano, "vendas")?.toLocaleString("pt-BR") ?? "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <details className="metodo">
        <summary>Como ler</summary>
        <p>São preços <b>declarados na venda</b> (guias de ITBI), não de anúncio nem de aluguel. Só residenciais; doações e heranças ficam de fora.</p>
        <p>A área usada é a construída do IPTU, que inclui áreas comuns: o m² aqui é menor que o de anúncios.</p>
        <p>Distrito com menos de 10 vendas no ano fica sem dado. Não é avaliação de um imóvel nem previsão.</p>
        <p>Dados: <a href="https://itbisp.com" target="_blank" rel="noreferrer">ITBI SP</a> (CC BY 4.0), a partir da Secretaria Municipal da Fazenda de São Paulo. Limites: Urbis (CC BY-SA 4.0).</p>
      </details>
    </article>
  );
}
