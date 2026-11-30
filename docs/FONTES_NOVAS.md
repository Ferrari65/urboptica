# Aquisição de fontes (30/11/2026)

## Integradas no protótipo (uso interno)

| Fonte | Obtido | Atributos e cobertura | Licença |
|---|---|---|---|
| [SGB, suscetibilidade a inundação](https://geoportal.sgb.gov.br/server/rest/services/gestaoterritorial/inundacao/FeatureServer/0) | 6.863 polígonos na região (GeoJSON) | `classe` Alta, Média, Baixa; `ano` 2019 em São Paulo | **pendente**: `copyrightText` vazio |
| SGB, enxurrada e corrida de massa (mesmo servidor) | 282 e 189 polígonos na região | classe "Suscetível"; 2013 a 2017 | pendente |
| SGB, `gestaoterritorial/risco/MapServer/0` | 202 setores na região; 9 na capital | setor, local, tipologia | pendente |
| [yssgor/sp-alagamentos](https://github.com/yssgor/sp-alagamentos), ramo `dados` | 8.057 páginas do CGE; 8.004 dias, 2005 a 30/11/2026 | zona, subprefeitura, horário, local, transitável | código MIT; **dados do CGE: pendente** |
| Urbis, subprefeituras | 32 polígonos (EPSG:31983, reprojetados) | nome | CC BY-SA 4.0 |
| Esri World Imagery | tiles sob demanda | imagem | **pendente**: sujeito aos termos da Esri |
| Mapzen Terrain Tiles (AWS Open Data) | tiles sob demanda | altitude | atribuição por fonte; conferir |

Limitações do histórico do CGE: contagem por subprefeitura; pontos não geocodificados; mede o que foi observado, sobretudo em vias; varia com a chuva.

## Encontradas, ainda não integradas

| Fonte | Situação |
|---|---|
| SSP, `baseDados/celularesSub/CelularesSubtraidos_<ano>.xlsx` | **Existe** (2026 com 73 MB, 2025 com 108 MB). A afirmação anterior de indisponibilidade estava errada. Download em andamento |
| SSP, `baseDados/veiculosSub/` e `baseDados/objetosSub/` | Respondem (45 MB e 336 MB em 2026) |
| RIGeo, item de São Paulo | Página responde; arquivos não baixados |
| CGE, página de alagamentos | Responde; já coberta pelo repositório |
| EOX s2cloudless | Tiles respondem; resolução de 10 m; licença varia por ano |

## ITBI por repositórios (30/11/2026)

| Repositório | Resultado | Uso |
|---|---|---|
| `itbisp/itbi-sp-dados`, commit `e5b82d9` | CSV agregado 2006 a 07/09/2026; 95 distritos casados com a Urbis; soma por distrito difere do total da cidade em até 2 vendas por ano | **Usado** |
| `felipe44776-eseg/crisp-dm-iptu-itbi-sp` | Parquet via Git LFS, 58 MB, 836.783 linhas; sem licença | Não usado |
| `pracadata/brazil-itbi` | Amostra: São Paulo só últimos 12 meses; licença "other" | Referência de licenciamento |
| `Rafaxdz-1000/dadosimob` | Biblioteca MIT que baixa do portal da prefeitura | Não testada: o portal recusa automação |

## Bloqueadas neste teste

| Fonte | Resultado | Caminho |
|---|---|---|
| ITBI (página e arquivo 2026) | 403 para cliente automatizado | **Baixar manualmente no navegador** e salvar em `data/raw/itbi/`; não vou contornar o bloqueio |
| Obras Abertas | conexão reiniciada | testar de outra rede |

## Não investigadas nesta rodada
SAISP, Cemaden, SP Águas (estações e chuva), MapBiomas, Copernicus, USGS, Planetary Computer, DataGeo, QUALAR, Metrô obras, Gestão Urbana, Plano Diretor, Transferegov, Banco Central, atualização do Termômetro e da Fipe. As oito delegacias sem área também continuam pendentes.
