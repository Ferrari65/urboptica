import { Grafico } from "./Grafico";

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
  const anos = Object.keys(dados.anos);
  const serie = area ? anos.map((a) => area.anos[a] ?? 0) : anos.map((a) => dados.anos[a]);
  const atual = serie[anos.indexOf(ano)];
  // média dos cinco anos anteriores ao escolhido
  const antes = serie.slice(Math.max(0, anos.indexOf(ano) - 5), anos.indexOf(ano));
  const media = antes.length ? antes.reduce((a, b) => a + b, 0) / antes.length : null;
  const parcial = ano === dados.ultimo.slice(0, 4);
  // média dos anos completos
  const completos = serie.filter((_, i) => anos[i] !== dados.ultimo.slice(0, 4));
  const historico = completos.reduce((a, b) => a + b, 0) / (completos.length || 1);
  const mensal = MESES.map((_, i) => dados.mensal[`${ano}-${String(i + 1).padStart(2, "0")}`] ?? 0);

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

      <h3>Ver no mapa</h3>
      <div className="alternar" role="group" aria-label="Visão do mapa">
        <button type="button" aria-pressed={!camadas.historico} onClick={() => onCamadas({ ...camadas, historico: false, inundacao: true })}>Onde o terreno inunda</button>
        <button type="button" aria-pressed={camadas.historico}
          onClick={() => onCamadas({ inundacao: false, enxurrada: false, corrida: false, setores: false, historico: true })}>Quantos registros</button>
      </div>
      {!camadas.historico && ([
        ["inundacao", "Suscetibilidade a inundação (SGB)"], ["enxurrada", "Suscetibilidade a enxurrada"],
        ["corrida", "Suscetibilidade a corrida de massa"], ["setores", `Setores de risco mapeados em campo (${dados.setores})`],
      ] as const).map(([k, nome]) => (
        <label key={k} className="chave">
          <input type="checkbox" checked={camadas[k]} onChange={(e) => onCamadas({ ...camadas, [k]: e.target.checked })} /> {nome}
        </label>
      ))}

      <Grafico titulo="Registros por ano (clique para escolher)" tipo="colunas" rotulos={anos} series={[{ nome: "Registros", valores: serie }]}
        marcado={anos.indexOf(ano)} onEscolher={(i) => onAno(anos[i])} parcial={anos.indexOf(dados.ultimo.slice(0, 4))}
        referencia={{ valor: Math.round(historico), nome: `média ${n(Math.round(historico))}` }} />
      <Grafico titulo={`Mês a mês em ${ano} (cidade)`} tipo="colunas" rotulos={MESES} series={[{ nome: "Registros", valores: mensal }]} marcado={mensal.indexOf(Math.max(...mensal))} />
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
