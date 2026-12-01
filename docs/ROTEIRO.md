# Roteiro por prioridade (30/11/2026)

Impacto, esforço e dependências são estimativas.

| Etapa | Entrega | Impacto | Esforço | Depende de | Situação |
|---|---|---|---|---|---|
| 1 | Busca por endereço, CEP e reversa | Alto | Médio | CNEFE | **Feita** no protótipo |
| 2 | Caminhada real, até 4 lugares, até 3 destinos, isócronas e nota nova | Alto | Médio | OSM, matriz R5 | **Feita** no protótipo; bicicleta e carro pendentes |
| 3 | V04 e ADR-009 | Alto | Baixo | | **Feito**; falta conferir 20 trajetos |
| 4 | Safety: painel por área de delegacia, períodos, dia e horário, revisão dos 50 pontos | Alto | Médio | SSP | **Parte feita** (12/2026): celulares 2024–2026, mapa de calor com filtro no mapa, dados até 10/2026; faltam residências e comércios e escolha por tipo de crime |
| 4b | Modos de exploração, raio de proximidade, camadas e glossário | Alto | Médio | OSM, GTFS | **Feita** no protótipo |
| 5 | Ambiente: suscetibilidade, setores e histórico de alagamentos | Alto | Médio | SGB, CGE, Urbis | **Parte feita**: chuva e PM2,5 estimados (Open-Meteo); vegetação e temperatura pendentes |
| 6 | Imobiliário: vendas por distrito 2006–2026 | Alto | Médio | ITBI agregado (CC BY 4.0) | **Feita** no protótipo; aluguel por distrito e rua/prédio pendentes |
| 7 | Celular, acessibilidade, desempenho | Alto | Médio | | **Parte feita**: celular revisado, texto maior, contraste, sem animação, rede lenta medida (10 MB de dados); PMTiles pendente |
| 8 | Relatório, link e favoritos | Médio | Médio | | **Feita**: PDF, link do endereço e do roteiro, salvos no navegador |
| 9 | Business: lacunas de serviços; CNPJ por CNAE | Médio | Alto | Licenças | Pendente |
| 10 | Future: obras e estações com estágio, linha do tempo | Médio | Alto | Fontes oficiais, algumas fora do ar no teste | Pendente |
| 11 | Portões 3 e 4: PMTiles, banco, cache, custos, outras cidades | Médio | Médio | Etapas 2 a 5 | Pendente |
| 12 | Assistente por IA | Baixo agora | Médio | Produto estável | **Parte feita**: pedido em frase no modo Hospedar, modelo local, listas fechadas |
| 13 | Hospedagem (Urbóptica Stay) | Alto | Médio | OSM, Commons, matriz R5 | **Feita** a primeira versão; preço de diária e imagem de rua dependem de decisão |
| 14 | Mobilidade: grade por hora, alcance por estação | Médio | Baixo | GTFS | **Feita**; tempo real depende da chave Olho Vivo |
| Paralelo | Licenças; concorrentes; referências visuais | Alto | Baixo | Envio dos pedidos por você | Pendente |

## Avaliação atualizada (opinião)

**O que mudou de ideia**
- Arquivos estáticos pré-calculados dão conta de endereço, nota e tempo de viagem. Hoje não vejo motivo para PostGIS no primeiro lançamento.
- O pré-cálculo de tempos funciona, mas a resolução de 0,7 km² é grosseira para quem mora perto de uma estação.
- A nota que saturava foi trocada (ver METODOLOGIA_NOTA.md); falta calibrar com usuários.

**Mais útil:** "onde consigo morar dados os meus destinos" e o dossiê do endereço.

**Informação que temos e não usamos:** ônibus no GTFS (22 mil paradas, só entra no tempo de viagem); nomes de estabelecimentos do CNEFE; horários da SSP; ruas e ciclovias do OSM.

**Módulo mais promissor:** Living com Mobility. Business é o melhor candidato a receita, depois.

**Para virar produto público:** licenças, preço com cobertura da cidade, caminhada real, celular, hospedagem e metodologia publicada.

**Ideias**
- Interseção de duas vidas: área que atende os destinos de duas pessoas.
- "O que eu perco se mudar": diferença entre o endereço atual e o candidato.
- Isócrona que cresce na tela, minuto a minuto, com a matriz já calculada.
- Alertas quando algo mudar no lugar salvo, para trazer o usuário de volta.

**Skills novas:** não recomendo instalar agora. O gargalo é dado e validação, não ferramenta de efeito.

**Rever:** o limite de um motor "completo". MOTIS é leve (143 MB parado), R5 acerta frequências mas é pesado; a decisão sai do V04.
