/** Qualidade dos dados: o que foi medido, o que é aproximado e o que falta. Sem porcentagem de confiança inventada. */
import { useEffect, useState } from "react";
import { fonte } from "./fonte";
import { Grafico } from "./Grafico";

interface Resumo { n: number; mediana: number; p90: number; p95: number; max: number; ate_25m: number; acima_100m: number }
interface Estat {
  amostra: number; sem_resultado: number; geral: Resumo;
  por_classe_nova: Record<string, Resumo>; histograma: Record<string, number[]>; faixas: string[];
  raios: Record<string, number>; validacao_cruzada: Record<string, { n_teste: number; dentro_do_raio: number }>;
}

type Nivel = "alta" | "media" | "baixa";
const conjuntos: [string, Nivel, string, string][] = [
  ["Preço de venda (ITBI)", "alta", "Conferido no CSV de origem", "Preço declarado; área do IPTU; distrito com menos de 10 vendas fica sem dado"],
  ["Horário das estações (Linhas 1, 2, 3 e 15)", "alta", "Tabela oficial do Metrô, 01/12/2026", "Demais linhas e CPTM sem fonte"],
  ["Ocorrências por hexágono", "media", "33 de 33 endereços iguais à recontagem", "Coordenadas repetidas; mês estatístico, não data do fato"],
  ["Ocorrências por delegacia", "media", "Série completa onde há limite", "8 delegacias sem limite desenhado"],
  ["Posição do endereço", "media", "395 endereços comparados ao OpenStreetMap", "Número não encontrado pode errar por quilômetros"],
  ["Inundação", "media", "33 de 33 iguais à camada original", "Carta do IPT de 2014; escala regional"],
  ["Comércio e serviços", "baixa", "Amostra conferida por fora num endereço", "OSM colaborativo, sem data de verificação"],
  ["Intervalo dos trens", "baixa", "Valores literais do GTFS", "Grade grosseira para o metrô"],
  ["Entradas de estação", "baixa", "221 entradas do OSM em 77 de 189 estações", "Nas demais, caminhada até o ponto da parada"],
];
const nomes: Record<Nivel, string> = { alta: "conferido", media: "aproximado", baixa: "incompleto" };

export function Qualidade() {
  const [e, setE] = useState<Estat | null>(null);
  useEffect(() => {
    fetch(fonte("qualidade.json")).then((r) => r.json() as Promise<Estat>).then(setE).catch(() => setE(null));
  }, []);
  return (
    <div className="grade">
      {e && (
        <ul className="kpis">
          <li className="kpi"><span>Endereços conferidos</span><strong>{e.geral.n}</strong><small>com referência independente do OSM</small></li>
          <li className="kpi"><span>Erro mediano</span><strong>{e.geral.mediana} m</strong><small>{e.geral.ate_25m}% a até 25 m</small></li>
          <li className="kpi"><span>Número no cadastro</span><strong>±{e.raios.exato} m</strong><small>9 em 10 casos; {e.validacao_cruzada.exato?.dentro_do_raio}% na conferência</small></li>
          <li className="kpi"><span>Número estimado</span><strong>±{e.raios.vizinho} m</strong><small>vizinho a até 20 números; {e.validacao_cruzada.vizinho?.dentro_do_raio}% na conferência</small></li>
        </ul>
      )}
      <section className="cartao-dados largo">
        <h3>O que dá para confiar</h3>
        <table className="ranking">
          <thead><tr><th scope="col">Dado</th><th scope="col">Situação</th><th scope="col">Como foi conferido</th><th scope="col">Limite principal</th></tr></thead>
          <tbody>
            {conjuntos.map(([nome, n, como, limite]) => (
              <tr key={nome}><th scope="row">{nome}</th><td><span className="selo-q" data-n={n}>{nomes[n]}</span></td><td>{como}</td><td>{limite}</td></tr>
            ))}
          </tbody>
        </table>
        <p className="sub">"Conferido" quer dizer que o número mostrado foi reproduzido na fonte original. Não há porcentagem de confiança: não existe método defensável para somar fontes tão diferentes num só número.</p>
      </section>
      {e && (["exato", "vizinho", "estimado"] as const).filter((c) => e.histograma[c]).map((c) => (
        <section key={c} className="cartao-dados">
          <Grafico titulo={`Erro de posição: ${c === "exato" ? "número no cadastro" : c === "vizinho" ? "número estimado por vizinho próximo" : "número sem vizinho próximo"} (${e.por_classe_nova[c].n} endereços)`}
            tipo="colunas" rotulos={e.faixas} series={[{ nome: "Endereços", valores: e.histograma[c] }]} marcado={0} />
          <p className="sub">Mediana {e.por_classe_nova[c].mediana} m, 9 em 10 até {e.por_classe_nova[c].p90} m, máximo {e.por_classe_nova[c].max.toLocaleString("pt-BR")} m.</p>
        </section>
      ))}
      <p className="ressalva">Referência: {e?.amostra ?? "—"} endereços com número do OpenStreetMap, 10 por subprefeitura e estratos perto de estações e de bordas de inundação; endereços de origem declarada IBGE ou prefeitura excluídos. O OSM também erra: a medida é de discordância entre as fontes. Raios calibrados em metade da amostra e conferidos na outra metade.</p>
    </div>
  );
}
