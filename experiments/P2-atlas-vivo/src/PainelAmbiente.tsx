import { useState } from "react";

export interface Alagamentos {
  anos: Record<string, number>;
  mensal: Record<string, number>;
  intransitaveis: Record<string, number>;
  primeiro: string;
  ultimo: string;
  dias: number;
  setores: number;
}
export interface Subprefeitura { id: string; nome: string; anos: Record<string, number> }
export interface CamadasRisco { inundacao: boolean; enxurrada: boolean; corrida: boolean; setores: boolean; historico: boolean }

export const coresInundacao = { Baixa: "#cde2fb", "Média": "#6da7ec", Alta: "#2a78d6" };
export const coresHistorico = ["#cde2fb", "#9ec5f4", "#6da7ec", "#3987e5", "#1c5cab"];

interface Props {
  dados: Alagamentos;
  ano: string;
  camadas: CamadasRisco;
  area: Subprefeitura | null;
  onAno: (a: string) => void;
  onCamadas: (c: CamadasRisco) => void;
}

const n = (v: number) => v.toLocaleString("pt-BR");
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

export function PainelAmbiente({ dados, ano, camadas, area, onAno, onCamadas }: Props) {
  const [tabela, setTabela] = useState(false);
  const anos = Object.keys(dados.anos);
  const serie = area ? anos.map((a) => area.anos[a] ?? 0) : anos.map((a) => dados.anos[a]);
  const atual = serie[anos.indexOf(ano)];
  // média dos cinco anos anteriores ao escolhido
  const antes = serie.slice(Math.max(0, anos.indexOf(ano) - 5), anos.indexOf(ano));
  const media = antes.length ? antes.reduce((a, b) => a + b, 0) / antes.length : null;
  const parcial = ano === dados.ultimo.slice(0, 4);
  const max = Math.max(...serie, 1);
  const mensal = MESES.map((_, i) => dados.mensal[`${ano}-${String(i + 1).padStart(2, "0")}`] ?? 0);
  const maxMes = Math.max(...mensal, 1);

  return (
    <article>
      <div className="destaque">
        <p>Alagamentos registrados</p>
        <h2>{area?.nome ?? "Cidade inteira"}</h2>
        <strong>{n(atual)}</strong>
        <small>pontos de alagamento anotados pelo CGE em {ano}{parcial ? ` (até ${dados.ultimo.split("-").reverse().join("/")})` : ""}</small>
      </div>
      <p className="leitura">
        {media === null || parcial
          ? `Em ${ano} foram ${n(atual)} registros${parcial ? ", com o ano ainda incompleto" : ""}.`
          : `Em ${ano} foram ${n(atual)} registros, ${atual > media ? "acima" : "abaixo"} da média dos cinco anos anteriores (${n(Math.round(media))}).`}{" "}
        Isso depende muito de quanto choveu: um ano menor não prova que o problema foi resolvido.
      </p>

      <h3>Camadas no mapa</h3>
      {([
        ["inundacao", "Suscetibilidade a inundação (SGB)"], ["enxurrada", "Suscetibilidade a enxurrada"],
        ["corrida", "Suscetibilidade a corrida de massa"], ["setores", `Setores de risco mapeados em campo (${dados.setores})`],
        ["historico", "Histórico de alagamentos por subprefeitura"],
      ] as const).map(([k, nome]) => (
        <label key={k} className="chave">
          <input type="checkbox" checked={camadas[k]} onChange={(e) => onCamadas({ ...camadas, [k]: e.target.checked })} /> {nome}
        </label>
      ))}

      <figure className="grafico">
        <figcaption>Registros por ano (clique para escolher)</figcaption>
        <div className="barras">
          {anos.map((a, i) => (
            <button key={a} type="button" aria-pressed={a === ano} aria-label={`${a}: ${serie[i]}`} title={`${a}: ${n(serie[i])}`} onClick={() => onAno(a)}>
              <i style={{ height: `${(serie[i] / max) * 100}%` }} />
              {(i % 5 === 0 || a === ano) && <small>{a.slice(2)}</small>}
            </button>
          ))}
        </div>
      </figure>
      <figure className="grafico">
        <figcaption>Meses de {ano} (cidade)</figcaption>
        <div className="barras">
          {mensal.map((v, i) => (
            <button key={i} type="button" disabled={!v} title={`${MESES[i]}: ${v}`} aria-label={`${MESES[i]}: ${v}`}>
              <i style={{ height: `${(v / maxMes) * 100}%` }} /><small>{MESES[i][0]}</small>
            </button>
          ))}
        </div>
      </figure>
      <button type="button" className="ajustar" aria-expanded={tabela} onClick={() => setTabela(!tabela)}>
        {tabela ? "Esconder a tabela" : "Ver em tabela"}
      </button>
      {tabela && (
        <table>
          <thead><tr><th scope="col">Ano</th><th scope="col">Registros</th></tr></thead>
          <tbody>{anos.map((a, i) => <tr key={a}><th scope="row">{a}</th><td>{n(serie[i])}</td></tr>)}</tbody>
        </table>
      )}

      <details className="metodo">
        <summary>O que isto mostra e o que não mostra</summary>
        <p><b>Suscetibilidade</b> é a tendência do terreno a inundar, calculada por modelo e conferida em campo pelo Serviço Geológico do Brasil. Não é previsão.</p>
        <p><b>Registros</b> são pontos anotados pelo CGE, principalmente em vias. Rua sem registro e área sem cor <b>não</b> significam ausência de risco.</p>
        <p>Ainda sem: chuva medida por estação, vegetação, temperatura do solo e qualidade do ar.</p>
        <p>Em emergência, ligue 199 (Defesa Civil). Esta tela não é sistema de alerta.</p>
      </details>
    </article>
  );
}
