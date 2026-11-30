/** Metadados de cada camada exibida. Mantenha em acordo com docs/INVENTARIO_DADOS.md e docs/LICENCAS.md. */
export const camadas = [
  {
    nome: "Ocorrências",
    origem: "SSP-SP, SPDadosCriminais",
    atualizacao: "arquivo de 28/10/2026, dados até 09/2026",
    cobertura: "município de São Paulo, últimos 12 meses",
    qualidade: "86,7% dos registros de 2026 têm coordenada no município (todos os tipos)",
    limites: "subnotificação; lesão dolosa com cerca de 55% de coordenadas; contagem abaixo de 5 omitida",
    licenca: "pendente",
  },
  {
    nome: "Metrô e CPTM",
    origem: "GTFS da SPTrans",
    atualizacao: "arquivos de 29/11/2026",
    cobertura: "linhas de metrô, monotrilho e CPTM",
    qualidade: "sem erros no validador após remover um campo opcional",
    limites: "intervalos programados, não a operação real; horário da Linha 17 diverge de outras fontes",
    licenca: "pendente",
  },
  {
    nome: "Limite do município",
    origem: "IBGE, API de malhas",
    atualizacao: "coletado em 30/11/2026; referência não informada",
    cobertura: "município de São Paulo",
    qualidade: "não avaliada",
    limites: "uso apenas como contorno e filtro",
    licenca: "pendente",
  },
  {
    nome: "Mapa-base e prédios",
    origem: "OpenFreeMap, OpenMapTiles, OpenStreetMap",
    atualizacao: "serviço externo, data não informada",
    cobertura: "mundial",
    qualidade: "varia por local; alturas de prédios incompletas",
    limites: "sem garantia de disponibilidade",
    licenca: "ODbL, com atribuição",
  },
];
