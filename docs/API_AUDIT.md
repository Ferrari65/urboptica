# HABITAT: auditoria de fontes (1ª rodada, 30/11/2026)

Testes feitos a partir de uma única máquina. "Respondeu" significa apenas resposta HTTP, sem validação de dados. Licenças marcadas "a confirmar" não foram lidas.

## 1. Validadas com dados reais

### SSP-SP: `SPDadosCriminais_2026.xlsx`
- URL: `https://www.ssp.sp.gov.br/assets/estatistica/transparencia/spDados/SPDadosCriminais_2026.xlsx`
- Sem autenticação. 140 MB. `Last-Modified` 28/10/2026. Cobre janeiro a setembro de 2026, em duas abas semestrais. O arquivo de 2025 (196 MB) também responde.
- Campos: BO, ano, delegacia, data, hora, período, tipo de local, bairro, logradouro, número, latitude, longitude, delegacia da circunscrição, rubrica, conduta, natureza apurada, mês e ano estatístico, código IBGE.
- Licença, redistribuição e uso comercial: **a confirmar**.

Perfil do município de São Paulo (jan–set/2026):

| Métrica | Valor |
|---|---|
| Registros (linhas) | 330.690 |
| Com coordenada dentro de um retângulo aproximado da capital | 287.025 (86,8%) |
| Sem hora preenchida | cerca de 36% |
| Furto (outros) | 177.797, 89,7% com coordenada |
| Roubo (outros) | 63.305, 94,2% |
| Furto de veículo | 27.785, 91,9% |
| Roubo de veículo | 5.108, 95,3% |
| Lesão corporal dolosa | 32.626, 55% |
| Homicídio doloso | 326, cerca de 67% |
| Latrocínio | 23 |
| Estupro e estupro de vulnerável | 0% com coordenada |

Consequências:
- Crimes sexuais só podem ser mostrados por distrito ou delegacia.
- Homicídio é raro e incompleto em coordenadas: não serve para hexágonos finos.
- Há até 458 registros no mesmo ponto em um trimestre. Hipótese não verificada: coordenada padrão (delegacia, centro de logradouro, estação). Investigar antes de qualquer mapa de calor.
- Linha não é vítima nem BO único. Há BOs com várias linhas.
- Celulares subtraídos, feminicídio, violência doméstica e estelionato não foram confirmados nesta base. Há indicação de terceiros de uma base `CelularesSubtraidos`, não testada.

### SPTrans: GTFS estático
- `https://www.sptrans.com.br/umbraco/Surface/PerfilDesenvolvedor/BaixarGTFS` respondeu sem login (14 MB, arquivos datados de 29/11/2026). Termos de uso **a confirmar**; o cadastro pode ser exigido formalmente.
- 1.351 rotas de ônibus, 9 de metrô/monotrilho, 7 da CPTM, cerca de 22 mil paradas, `shapes.txt` e `frequencies.txt`.
- Inclui L6 e L17. Confirmar se já operam antes de usá-las em isócronas.
- Calendário válido até 01/06/2027. Horários baseados em frequência, não na operação real.

### dadoscrimesp (GitHub)
- `JeanBR1993/dadoscrimesp-dados`, CC BY-SA 4.0, atualizado em 16/11/2026. Séries mensais por delegacia desde 2002, GeoJSON das áreas e população do Censo 2022 (conforme repositório; conteúdo não inspecionado).
- O site `dadoscrimesp.com.br` falhou aqui por erro de verificação de revogação TLS no cliente Windows.
- ShareAlike pode contaminar derivados. Usar como conferência, não como base.

### Termômetro
- `https://termometro.app/api/v1/anuncios` funciona, sem chave, com CORS aberto. 210.896 anúncios no ar em 30/11/2026, com coordenada, condomínio, IPTU e área. Limites: 60/min, 2.000/dia, 200 por página.
- A própria API declara a origem: "anúncios publicados no QuintoAndar, coletados pelo Termômetro". Histórico desde 02/11/2026.
- Os termos do Termômetro dizem que ofertas de terceiros pertencem aos titulares e não concedem licença de redistribuição. Os termos do QuintoAndar proíbem coleta automatizada sem autorização escrita (lido via resultado de busca).
- **Classificação: não recomendada.** Funciona tecnicamente, mas não pode sustentar o produto.

## 2. Responderam, falta validar conteúdo

| Fonte | Observação |
|---|---|
| Urbis (CKAN) | 44 conjuntos, entre eles `zoneamento`, `lotes-fiscais`, `distritos-municipais`, `logradouros-geoinfo`, `macroareas`, `areas-contaminadas`. Substitui boa parte do GeoSampa. Licença a confirmar |
| IBGE API de localidades | JSON do município 3550308 |
| Overture (STAC) | Catálogo responde |
| Planetary Computer (STAC) | Responde |
| INPE Brazil Data Cube (STAC) | Responde; alternativa nacional não citada no briefing |
| Geofabrik, Ipea Acesso a Oportunidades, DataSUS/CNES, Banco Central, ARTESP GTFS, Metrô obras, CET, Trânsito Agora | Página responde |

## 3. Exigem autenticação ou contrato

| Fonte | Situação |
|---|---|
| SPTrans Olho Vivo | 401 sem token. Token gratuito por cadastro |
| TomTom Traffic | Preço oficial citado em busca: 50 mil tiles/dia e 2,5 mil outras requisições/dia grátis. Armazenamento de histórico **não confirmado** |
| HERE Traffic | Terceiros citam 5 mil requisições grátis/mês. Não confirmado |
| QuintoAndar | Exige autorização escrita; nenhuma API pública de anúncios encontrada |

## 4. Falharam neste teste

| Fonte | Resultado | Alternativa |
|---|---|---|
| ITBI (página da Fazenda) | 403 ao cliente automatizado. Há `.xlsx` anuais desde 2006, atualizados mensalmente (segundo a busca) | Download manual; não contornar |
| Obras Abertas | Conexão reiniciada | Retestar de outra rede |
| Monitoramento PDE e Gestão Urbana | Falha de conexão/TLS | Retestar; Urbis cobre zoneamento |
| GeoSampa | Sem resposta | Fora do projeto por decisão |
| Overpass | 406 e depois sem resposta | Usar extrato Geofabrik |

## 5. Não auditadas

Natural Earth, ArcGIS Hub, Living Atlas, Base dos Dados, dados.gov.br, INDE, AWS Open Data, Source Cooperative, SIDRA, ObservaSampa, Atlas da Violência, FBSP, SINESP, FipeZAP, Kenlo, DataZAP, Chave7, ImobiBrasil, ImovelBase, Waze for Cities, Google Routes, INEP, Anatel, SINISA, CNPJ, MapBiomas, DataGeo, Copernicus, USGS, Earth Engine, Cemaden, GeoSGB, SACE, Transferegov, KMZ do Olho Vivo.

Nenhuma delas deve ser tratada como disponível até a 2ª rodada.
