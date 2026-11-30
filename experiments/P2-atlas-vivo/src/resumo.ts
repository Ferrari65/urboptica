/**
 * Transforma os dados de um endereço em respostas curtas. Funções puras.
 * Regra: falta de dado vira "sem dado", nunca "sem risco" ou "sem serviço".
 */
export type Tom = "bom" | "atencao" | "neutro" | "semdado";
export interface Item { tema: string; frase: string; tom: Tom; detalhe: string }

export interface Entrada {
  /** minutos a pé; null = nada mapeado ao alcance; undefined = ainda calculando */
  mercado: number | null | undefined;
  farmacia: number | null | undefined;
  /** metros até a estação de trilho, em linha reta */
  estacao: { nome: string; metros: number };
  destinos: { nome: string; minutos: number | null }[];
  /** riscos de água no ponto; null = camada não carregada */
  riscos: { tipo: string; classe: string }[] | null;
  /** furtos e roubos da área de delegacia; null = ponto sem área */
  seguranca: { area: string; atual: number; variacao: number | null } | null;
  /** preço do m² do distrito; null = sem dado */
  venda: { distrito: string; m2: number; cidade: number; ano: string } | null;
}

const n = (v: number) => v.toLocaleString("pt-BR");
const pct = (v: number) => `${Math.abs(Math.round(v))}%`;

function servico(tema: string, um: string, minutos: number | null | undefined): Item {
  if (minutos === undefined) return { tema, tom: "neutro", frase: "Calculando o caminho a pé", detalhe: "" };
  if (minutos === null) {
    return { tema, tom: "semdado", frase: `Nenhum registro de ${um} ao alcance no mapa`, detalhe: "Pode existir e não estar no OpenStreetMap." };
  }
  return {
    tema, tom: minutos <= 10 ? "bom" : "atencao",
    frase: `${um[0].toUpperCase()}${um.slice(1)} a ${minutos} min a pé`, detalhe: "Caminho pelas ruas, OpenStreetMap.",
  };
}

export function resumir(e: Entrada): Item[] {
  const itens: Item[] = [];
  for (const d of e.destinos) {
    itens.push(d.minutos === null
      ? { tema: "Deslocamento", tom: "atencao", frase: `Mais de 1 hora até ${d.nome}`, detalhe: "Transporte público, horários programados." }
      : { tema: "Deslocamento", tom: d.minutos <= 45 ? "bom" : "atencao", frase: `${d.minutos} min até ${d.nome}`, detalhe: "Transporte público, saída às 8h, horários programados." });
  }
  const m = Math.round(e.estacao.metros / 10) * 10;
  itens.push({
    tema: "Transporte", tom: e.estacao.metros <= 800 ? "bom" : "atencao",
    frase: `Estação ${e.estacao.nome} a ${m < 1000 ? `${m} m` : `${(m / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} km`}`,
    detalhe: "Metrô ou trem, distância em linha reta.",
  });
  itens.push(servico("No dia a dia", "mercado", e.mercado), servico("No dia a dia", "farmácia", e.farmacia));

  if (e.riscos === null) {
    itens.push({ tema: "Água", tom: "semdado", frase: "Mapa de inundação ainda não carregado", detalhe: "" });
  } else if (e.riscos.length) {
    itens.push({
      tema: "Água", tom: "atencao",
      frase: `Área com tendência a ${e.riscos.map((r) => `${r.tipo} (${r.classe.toLowerCase()})`).join(" e ")}`,
      detalhe: "Serviço Geológico do Brasil. Tendência do terreno, não previsão.",
    });
  } else {
    itens.push({
      tema: "Água", tom: "neutro", frase: "Fora das áreas de inundação já mapeadas",
      detalhe: "Isso não garante que o imóvel não alague.",
    });
  }

  const s = e.seguranca;
  itens.push(!s
    ? { tema: "Ocorrências", tom: "semdado", frase: "Sem área de delegacia desenhada neste ponto", detalhe: "Não significa que não haja ocorrências." }
    : {
      tema: "Ocorrências", tom: s.variacao !== null && s.variacao > 5 ? "atencao" : "neutro",
      frase: s.variacao === null ? `${n(s.atual)} furtos e roubos em 12 meses`
        : Math.abs(s.variacao) < 5 ? "Furtos e roubos estáveis em um ano"
          : `Furtos e roubos ${s.variacao > 0 ? "subiram" : "caíram"} ${pct(s.variacao)} em um ano`,
      detalhe: `${n(s.atual)} registros na área do ${s.area}. Não diz se o lugar é seguro.`,
    });

  const v = e.venda;
  if (!v) {
    itens.push({ tema: "Preço de venda", tom: "semdado", frase: "Poucas vendas para calcular", detalhe: "" });
  } else {
    const dif = ((v.m2 - v.cidade) / v.cidade) * 100;
    itens.push({
      tema: "Preço de venda", tom: "neutro",
      frase: `R$ ${n(v.m2)} por m² em ${v.distrito}`,
      detalhe: `${Math.abs(dif) < 5 ? "Perto da" : `${pct(dif)} ${dif > 0 ? "acima" : "abaixo"} da`} mediana da cidade. Vendas de ${v.ano}; não é aluguel.`,
    });
  }
  return itens;
}
