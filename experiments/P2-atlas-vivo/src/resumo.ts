/**
 * Transforma os dados de um endereço em respostas curtas. Funções puras.
 * Regra: falta de dado vira "sem dado", nunca "sem risco" ou "sem serviço".
 */
export type Tom = "bom" | "atencao" | "neutro" | "semdado";
export const grupos = ["Deslocamento", "Dia a dia", "Riscos", "Preço"] as const;
export interface Item {
  id: string;
  grupo: (typeof grupos)[number];
  /** nome da linha na comparação */
  rotulo: string;
  frase: string;
  curto: string;
  tom: Tom;
  detalhe: string;
  /** de quando é o dado */
  data?: string;
}

export interface Entrada {
  /** a área de inundação passa dentro do raio de incerteza da posição */
  bordaInundacao?: boolean;
  /** posição sem raio confiável: não afirmar dentro ou fora de áreas */
  posicaoIncerta?: boolean;
  /** sem a rede de ruas não há como calcular o caminho: não é o mesmo que não existir */
  semRuas?: boolean;
  /** caminhada que a pessoa considera boa; 10 se não escolheu */
  limite?: number;
  /** minutos a pé; null = nada mapeado ao alcance; undefined = ainda calculando */
  mercado: number | null | undefined;
  farmacia: number | null | undefined;
  /** metros até a estação de trilho, em linha reta */
  estacao: { nome: string; metros: number };
  destinos: { nome: string; minutos: number | null }[];
  /** riscos de água no ponto; null = camada não carregada */
  riscos: { tipo: string; classe: string }[] | null;
  /** furtos e roubos pelos pontos dos boletins na área de cerca de 0,7 km² em volta; null = sem dado ou contagem pequena */
  celula?: { furto: number | null; roubo: number | null } | null;
  /** furtos e roubos da área de delegacia; null = ponto sem área */
  seguranca: { area: string; atual: number; variacao: number | null } | null;
  /** preço do m² do distrito; null = sem dado */
  venda: { distrito: string; m2: number; cidade: number; ano: string } | null;
}

const n = (v: number) => v.toLocaleString("pt-BR");
const pct = (v: number) => `${Math.abs(Math.round(v))}%`;

// o cálculo é entre áreas: dentro da mesma área daria zero
const tempo = (m: number) => (m < 5 ? "menos de 5 min" : `${m} min`);

function servico(id: string, um: string, minutos: number | null | undefined, limite: number): Item {
  const nome = `${um[0].toUpperCase()}${um.slice(1)}`;
  const base = { id, grupo: "Dia a dia" as const, rotulo: `${nome} a pé` };
  if (minutos === undefined) return { ...base, tom: "neutro", frase: "Calculando o caminho a pé", curto: "calculando", detalhe: "" };
  if (minutos === null) {
    return { ...base, tom: "semdado", frase: `Nenhum registro de ${um} ao alcance no mapa`, curto: "sem dado", detalhe: "Pode existir e não estar no OpenStreetMap." };
  }
  return { ...base, tom: minutos <= limite ? "bom" : "atencao", frase: `${nome} a ${minutos} min a pé`, curto: `${minutos} min`, detalhe: "Caminho pelas ruas, OpenStreetMap." };
}

export function resumir(e: Entrada): Item[] {
  const limite = e.limite ?? 10;
  const itens: Item[] = [];
  e.destinos.forEach((d, k) => {
    const base = { id: `destino${k}`, grupo: "Deslocamento" as const, rotulo: `Até ${d.nome}` };
    itens.push(d.minutos === null
      ? { ...base, tom: "atencao", frase: `Mais de 1 hora até ${d.nome}`, curto: "mais de 1 h", detalhe: "Transporte público, horários programados." }
      : { ...base, tom: d.minutos <= 45 ? "bom" : "atencao", frase: `${tempo(d.minutos)} até ${d.nome}`, curto: tempo(d.minutos), detalhe: "Transporte público, saída às 8h, calculado entre áreas de 0,7 km²." });
  });
  const m = Math.round(e.estacao.metros / 10) * 10;
  const distancia = m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`;
  itens.push({
    id: "estacao", grupo: "Deslocamento", rotulo: "Metrô ou trem",
    tom: e.estacao.metros <= limite * 80 ? "bom" : "atencao",
    frase: `Estação ${e.estacao.nome} a ${distancia}`, curto: `${e.estacao.nome}, ${distancia}`,
    detalhe: "Distância em linha reta.",
  });
  const dia = [servico("mercado", "mercado", e.mercado, limite), servico("farmacia", "farmácia", e.farmacia, limite)];
  itens.push(...(e.semRuas
    ? dia.map((d): Item => ({ ...d, tom: "semdado", frase: `${d.rotulo}: só no site completo`, curto: "sem dado", detalhe: "Este arquivo não leva o mapa de ruas." }))
    : dia));

  const agua = { id: "agua", grupo: "Riscos" as const, rotulo: "Inundação" };
  if (e.riscos === null) {
    itens.push({ ...agua, tom: "semdado", frase: "Mapa de inundação ainda não carregado", curto: "sem dado", detalhe: "" });
  } else if (e.posicaoIncerta) {
    itens.push({ ...agua, tom: "semdado", frase: "Posição incerta: não dá para dizer se está em área de inundação", curto: "posição incerta", detalhe: "Arraste o marcador até o imóvel para conferir." });
  } else if (e.bordaInundacao && !e.riscos.length) {
    itens.push({ ...agua, tom: "atencao", frase: "Na borda de uma área com tendência a inundação", curto: "na borda", detalhe: "A área passa dentro da margem de erro da posição. Confira o marcador e visite o local." });
  } else if (e.riscos.length) {
    const lista = e.riscos.map((x) => `${x.tipo} (${x.classe.toLowerCase()})`).join(" e ");
    itens.push({ ...agua, tom: "atencao", frase: `Área com tendência a ${lista}`, curto: lista, detalhe: "Serviço Geológico do Brasil. Tendência do terreno, não previsão." });
  } else {
    itens.push({ ...agua, tom: "neutro", frase: "Fora das áreas de inundação já mapeadas", curto: "fora do mapeado", detalhe: "Isso não garante que o imóvel não alague." });
  }

  const s = e.seguranca;
  const crime = { id: "ocorrencias", grupo: "Riscos" as const, rotulo: "Furtos e roubos, 12 meses" };
  const cel = e.celula;
  const emVolta = cel && cel.furto !== null && cel.roubo !== null ? cel.furto + cel.roubo : null;
  itens.push(!s
    ? emVolta !== null
      ? {
        ...crime, tom: "neutro", frase: `${n(emVolta)} furtos e roubos registrados em volta, em 12 meses`, curto: `${n(emVolta)} em volta`,
        detalhe: "Contagem pelos pontos informados nos boletins, numa área de cerca de 0,7 km². Este ponto fica numa delegacia sem limite desenhado, por isso não há série por área.",
      }
      : { ...crime, tom: "semdado", frase: "Sem área de delegacia desenhada neste ponto", curto: "sem dado", detalhe: "Não significa que não haja ocorrências." }
    : {
      ...crime, tom: s.variacao !== null && s.variacao > 5 ? "atencao" : "neutro",
      frase: s.variacao === null ? `${n(s.atual)} furtos e roubos em 12 meses`
        : Math.abs(s.variacao) < 5 ? "Furtos e roubos estáveis em um ano"
          : `Furtos e roubos ${s.variacao > 0 ? "subiram" : "caíram"} ${pct(s.variacao)} em um ano`,
      curto: `${n(s.atual)} registros`,
      detalhe: `${n(s.atual)} registros na área do ${s.area}. Não diz se o lugar é seguro.`,
    });

  const v = e.venda;
  const preco = { id: "preco", grupo: "Preço" as const, rotulo: "m² nas vendas" };
  if (!v) {
    itens.push({ ...preco, tom: "semdado", frase: "Poucas vendas para calcular", curto: "sem dado", detalhe: "" });
  } else {
    const dif = ((v.m2 - v.cidade) / v.cidade) * 100;
    itens.push({
      ...preco, tom: "neutro", frase: `R$ ${n(v.m2)} por m² em ${v.distrito}`, curto: `R$ ${n(v.m2)}`,
      detalhe: `${Math.abs(dif) < 5 ? "Perto da" : `${pct(dif)} ${dif > 0 ? "acima" : "abaixo"} da`} mediana da cidade. Vendas de ${v.ano}; não é aluguel.`,
    });
  }
  const datas: Record<string, string> = {
    estacao: "transporte de nov/2026", mercado: "mapa de nov/2026", farmacia: "mapa de nov/2026",
    agua: "carta IPT de 2014, base SGB", ocorrencias: "dados até out/2026", preco: "vendas de 2025",
  };
  return itens.map((i) => ({ ...i, data: i.id.startsWith("destino") ? "horários de nov/2026" : datas[i.id] }));
}
