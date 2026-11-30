# HABITAT: avaliação estratégica (30/11/2026)

Fontes e evidências em [API_AUDIT.md](API_AUDIT.md). Custos, prazos e opiniões abaixo são estimativas e julgamento, não medições.

## Resumo e discordâncias

1. **O escopo é grande demais para um primeiro produto.** São seis produtos. Lançar os seis significa seis coisas medianas.
2. **O centro deve ser o endereço, não os módulos.** O Dossiê Territorial é o produto; os módulos são seções e camadas dele.
3. **Não há, hoje, fonte livre e lícita de anúncios.** Living não pode começar como portal de imóveis.
4. **Trânsito em tempo real não deve estar no MVP.** Caro, restrito em licença e já bem resolvido por Google e Waze.
5. **Mapa de crime sozinho não diferencia.** Já existem Mapa de Crimes, BairroSafe, Rua Segura e Crime Brasil.
6. **Nota única de bairro é um erro.** Estigmatiza periferias e esconde a subnotificação.
7. **Efeitos gráficos não são o diferencial.** O diferencial é a resposta correta, explicada e rápida; o visual a torna memorável.

## Respostas às 40 perguntas

**1. O que acho.** Boa ideia, com execução arriscada pelo tamanho. O núcleo forte é "o que significa morar neste endereço?".

**2. Utilidade pública.** Sim. Escolher moradia é decisão cara, rara e mal informada.

**3. Diferenciais.** Isócrona por transporte público cruzada com custo de moradia; comparação de endereços; fonte e data em cada número; incerteza visível; histórico de transações reais (ITBI).

**4. Semelhantes.** Brasil: Rua Segura, BairroSafe, Mapa de Crimes, Termômetro (preço), portais imobiliários. Fora: Local Logic, NeighborhoodScout, Walk Score, Felt/CARTO (ferramentas, não consumidor). Não testei esses produtos por dentro.

**5. Como superar.** Unir custo, tempo e contexto numa só resposta; permitir pesos do usuário; mostrar o que não se sabe; relatório compartilhável.

**6. Fontes a escolher.** SSP-SP direta, GTFS SPTrans, OSM (Geofabrik), Overture, Urbis, IBGE Censo 2022, ITBI, CNES, INEP, MapBiomas. As cinco últimas ainda precisam de validação.

**7. Descartar.** GeoSampa (decisão sua); anúncios do Termômetro; scraping de portais; Overpass em produção; dadoscrimesp como base primária; Google Places como armazenamento (restrição de termos, a confirmar na leitura oficial).

**8. APIs novas.** STAC do INPE (Brazil Data Cube) e catálogo STAC da Overture. Não encontrei API nova e lícita de anúncios.

**9 e 10. Arquitetura e stack.** Monólito modular, dados estáticos pré-processados e pouco servidor.
- Web: Vite + React 19 + TypeScript, MapLibre GL JS 6, deck.gl 9.4, TanStack Query, Zustand, Motion, ECharts.
- API: FastAPI + SQLAlchemy 2 + GeoAlchemy2 + Pydantic.
- Dados: PostgreSQL + PostGIS; DuckDB Spatial no ETL; GeoParquet; PMTiles em armazenamento de objetos.
- Rotas: **MOTIS** ou **OpenTripPlanner** para transporte público, decidido por um spike comparativo; Valhalla só se for preciso carro, bicicleta e pedestre com mais controle.
- Geocodificação: começar com base local de logradouros e OSM; Pelias ou Nominatim depois.
- ETL: scripts Python idempotentes com agendador simples; Prefect quando houver várias fontes recorrentes.
- Landing page: Astro ou página estática separada. SSR do dossiê compartilhado só quando SEO for prioridade; nesse momento reavaliar Next.js.
- Fora por ora: Redis, WebSockets, Martin, GeoServer, Airflow, n8n, Cesium, R3F, ML.
- Risco a testar primeiro: deck.gl 9.4 com MapLibre 6 (ESM, WebGL2). O deck.gl 10 está em alpha.

**11. Prioridades.** Busca de endereço, dossiê, isócrona de transporte, comparação, segurança agregada, infraestrutura no entorno.

**12. Desnecessárias no início.** Ônibus ao vivo, previsão de valorização, 3D Tiles, Visual Lab como produto, cobertura de internet, poluição sonora, três níveis de qualidade gráfica (começar com automático mais "reduzir efeitos").

**13. O que falta.** "Cabe no meu bolso?" (custo total com transporte e valor do tempo); dois destinos de trabalho (casais); acessibilidade para cadeirantes; horário noturno; página pública de metodologia e canal de contestação; modo "tenho um anúncio na mão", em que o usuário cola preço e endereço e o HABITAT contextualiza sem coletar nada.

**14. Safety com mais destaque?** Não como vitrine. Deve ser uma seção excelente do dossiê. Liderar com crime atrai medo, risco reputacional e concorrência direta.

**15. Dossiê como centro?** Sim, sem dúvida.

**16. Organização.** Três verbos no lugar de seis módulos:
- **Descobrir** (onde posso morar: orçamento, tempo, pesos).
- **Entender** (dossiê de um lugar).
- **Comparar** (dois ou três lugares).

Segurança, mobilidade, ambiente e futuro viram camadas e seções. Business e Invest são produtos B2B posteriores.

**17. Modelo imobiliário.** Primeiro descritivo: mediana e quartis de valor por m² no ITBI, por região e ano, com tamanho de amostra e supressão. Depois, modelo hedônico (LightGBM) com validação temporal e por blocos espaciais, intervalo por quantis ou conformal. Cuidado: valor declarado em ITBI não é preço de mercado garantido e não informa aluguel.

**18. Trânsito barato.** MVP: velocidades derivadas das posições do Olho Vivo, acumuladas por trecho e horário, se os termos permitirem armazenar. Representa corredores de ônibus, não o tráfego de carros. TomTom apenas como camada ao vivo sob demanda, sem persistir.

**19. Anúncios atualizados.** Feeds autorizados (VRSync/XML/CSV) de imobiliárias parceiras, com expiração automática quando o item sai do feed. Até haver parceiros, não mostrar anúncios: usar ITBI, índices públicos e o anúncio colado pelo usuário.

**20. Riscos técnicos.** Qualidade das coordenadas; geocodificação de endereços brasileiros; custo de calcular isócronas em escala; deduplicação de pontos de interesse; mudanças de esquema sem aviso; manutenção solo de muitas fontes.

**21. Riscos de licença.** Anúncios; ODbL do OSM em bases derivadas (share-alike); CC BY-SA do dadoscrimesp; termos de TomTom/HERE; redistribuição da SSP ainda não confirmada; nome "HABITAT" (muito usado, inclusive pela ONU-Habitat; checar INPI e domínio, não verificado).

**22. Custo mensal estimado.** Desenvolvimento local: zero. MVP público: US$ 30–100 (um VPS de 16 GB, armazenamento de objetos para tiles, domínio). Com tráfego pago ou IA, variável e com teto configurado.

**23. Local.** Todo o ETL, PostGIS, geração de tiles, roteamento e protótipos, via Docker (instalado). Faltam GDAL, tippecanoe e psql no host; usar contêineres.

**24. Pago.** Hospedagem, trânsito ao vivo em volume, LLM comercial, geocodificação premium.

**25 e 26. Skills e MCPs.** Ver [SKILLS_AND_PLUGINS.md](SKILLS_AND_PLUGINS.md).

**27. Motion.** Câmera nativa do MapLibre para o mapa; Motion para interface; GSAP só na landing; transições de atributos do deck.gl para dados.

**28. Efeitos mais surpreendentes.** Ver seção abaixo.

**29. Pouco explorado.** Ver "Ideias próprias".

**30. Direção artística.** Ver seção abaixo.

**31. Referências.** Isoscope (FH Potsdam, isócronas por horário), Flowmap.gl (fluxos), showcase do deck.gl, A/B Street (explorador de 15 minutos). Não fiz análise visual das referências nesta rodada.

**32. Efeito e desempenho.** Orçamento fixo: um efeito animado por vez, parar o loop quando nada muda, medir em notebook modesto e celular, respeitar `prefers-reduced-motion`.

**33. MVP.** Digitar um endereço e um destino e receber dossiê com tempo de deslocamento, isócrona, infraestrutura em 15 minutos, ocorrências agregadas com série histórica e contexto de preço por ITBI; comparar dois; compartilhar por link. Uma cidade, sem IA, sem anúncios.

**34. Ordem.** Ver "Roteiro".

**35. Recorrência.** A busca de moradia é episódica; não prometer uso diário. Criar retorno com alertas de mudança no lugar salvo, dossiês compartilhados e páginas públicas por distrito.

**36. Monetização.** Cidadão grátis. Pago: relatório avançado, API, widget para imobiliárias, análise para pequenos negócios. Nunca vender destaque que altere a análise.

**37. Outras cidades.** Cada cidade é um pacote de adaptadores e uma configuração, com um contrato comum de dados. Segurança pública não é comparável entre estados; não prometer ranking nacional.

**38. Reconhecimento.** Metodologia aberta, um visual cartográfico próprio e estudos públicos com os dados.

**39. O que faria diferente.** Um vertical completo antes de largura; sem anúncios no início; sem trânsito ao vivo; sem ML antes de ter dado; IA por último.

**40. Para ser excepcional.** Responder em segundos, num mapa que mostra o alcance da vida de uma pessoa, e dizer com franqueza o que não se sabe.

## Ideias próprias

- **Mapa do possível:** o mapa começa pelo seu orçamento e seus destinos; o que não cabe se apaga.
- **Relógio da cidade:** girar a hora do dia deforma a isócrona (partidas reais do GTFS).
- **Interseção de vidas:** duas isócronas, de duas pessoas, e a área comum.
- **Lentes de incerteza:** hexágonos com pouca amostra ficam hachurados, nunca coloridos com falsa precisão.
- **Perfil da caminhada:** o trajeto até o metrô como uma fita, com distância, inclinação, travessias e arborização, quando houver dado.
- **Antes e depois de uma estação:** isócrona atual contra cenário com linha futura, rotulado como hipotético.

## Metodologia de segurança recomendada

- Fonte primária SSP-SP; contagem de registros por natureza, com aviso de que não é contagem de vítimas.
- H3 resolução 8 (cerca de 0,7 km²) como padrão; 9 só com volume suficiente.
- Janela mínima de 12 meses; supressão abaixo de 5.
- Crimes sexuais e violência doméstica apenas por distrito ou maior.
- Comparar com a mediana da cidade e com o mesmo período anterior. Sem rótulos "seguro" ou "perigoso".
- Taxa por 100 mil só onde a população residente faz sentido; em centros de passagem, exibir contagem e densidade com aviso.
- Marcar e tratar pontos empilhados antes de agregar.
- Sem animação de pulso ou piscar; sem aparência de tempo real.

## Direção artística

| Direção | Ideia | Força | Risco |
|---|---|---|---|
| **A. Atlas Vivo** (recomendada) | Cartografia editorial: papel claro mineral, tinta, relevo suave, tipografia serifada em topônimos; modo noturno próprio | Legível, autoral, imprime bem em PDF | Exige muito cuidado tipográfico |
| B. Observatório Noturno | Escuro, fluxos luminosos, 3D | Impacto imediato | Parece genérico "tech"; dramatiza crime |
| C. Maquete | Cidade como modelo físico branco, sombras e cores só nos dados | Memorável | Custo de GPU e pouco útil na visão de planta |

Recomendo A como base, com um momento de maquete no zoom de endereço. Antes de fechar, montar as três sobre o mesmo recorte real e comparar na tela.

## Efeitos cartográficos

- **Úteis:** isócrona que cresce ao longo da rede real; transição temporal interpolada de cor em hexágonos; relevo sombreado; trilhas de linhas selecionadas; destaque por esmaecimento do contexto; hachura de incerteza.
- **Com moderação:** extrusão de preço (sempre com opção 2D), edifícios 3D, globo na abertura.
- **Evitar:** bloom em dados, partículas decorativas, mapa de calor de crime com brilho, WGSL/WebGPU neste momento.
- `pmndrs/lamina` está arquivado; não usar.

## Visual Lab

Uma rota `/lab` disponível só em desenvolvimento, usando os mesmos componentes e um recorte real fixo. Sem Storybook no início.

## IA

LLM converte a frase em um esquema validado (orçamento, destinos, tempos, filtros) e chama funções fixas. Sem SQL livre. A interface mostra os filtros entendidos e permite corrigir. Sem IA, os mesmos filtros funcionam manualmente.

## Roteiro

1. **Spikes (1–2 semanas):** MapLibre 6 + deck.gl; isócrona com GTFS em MOTIS e OTP; limpeza das coordenadas da SSP; licenças.
2. **Fatia vertical:** um distrito, do dado à tela.
3. **Direção de arte** sobre essa fatia real.
4. **Cidade inteira:** dossiê, mobilidade, infraestrutura, segurança.
5. **Comparar e compartilhar**, depois PDF.
6. **Beta público** e medição de uso.
7. Parcerias de anúncios, Descobrir completo, Future.
8. IA, Business, Invest.

Design, desempenho, acessibilidade e testes entram em cada etapa, não numa fase final.

## Decisões que preciso de você

1. Dossiê como centro e Descobrir/Entender/Comparar no lugar dos seis módulos?
2. MVP sem anúncios e sem trânsito ao vivo?
3. Equipe e tempo disponíveis por semana (muda o roteiro)?
4. Criar um repositório Git próprio em `HABITAT`? Hoje a pasta pertence ao repositório que tem o `Desktop` como raiz.
