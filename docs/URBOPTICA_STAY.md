# Urbóptica Stay: estado, opiniões e plano (01/12/2026)

Pedido da pessoa responsável: o objetivo principal passa a ser ajudar quem visita São Paulo a escolher onde se hospedar, preservando a busca de moradia e a exploração.

## Entregue nesta primeira fatia

- Modo **Hospedar**: roteiro com nove lugares, pesos, filtro de inundação, oito regiões ordenadas com foto, parcelas da nota, estabilidade, matriz de tempos, comparação entre tempo e oferta de hospedagem, galeria e lista de hospedagens.
- Fontes novas: hospedagem, restaurantes e pontos do roteiro do OpenStreetMap (ODbL), 489 hospedagens com nome; fotos do Wikimedia Commons, consultadas ao vivo, com data, autor e licença.

## Método

Uma região candidata por estação de metrô ou trem. Soma ponderada com limites fixos (`src/stay.ts`), critério sem dado fora da média, estabilidade por variação de até 50% nos pesos, fronteira de Pareto entre tempo médio e número de hospedagens. Diferente da moradia: não usa escola, saúde nem farmácia, e o tempo vale para vários destinos.

Limitações: tempo só de transporte público, uma saída às 8h, entre áreas de 0,7 km²; sem preço, datas, disponibilidade ou avaliação; furtos e roubos refletem circulação e vêm desligados; "restaurantes" é contagem, não qualidade.

## O que não foi feito

Preço e disponibilidade; datas de viagem; pedido em linguagem natural (Ollama); Google Street View, Mapillary e KartaView; marcadores novos no mapa para hospedagem e atrações; painéis móveis e redimensionáveis; filtro cruzado entre gráfico e mapa; calendários e matrizes de calor de ocorrências; tempo de carro e a pé por itinerário; vegetação, calor, ar e chuva; PMTiles e medição de desempenho; pesquisa e instalação de novas skills.

## Minhas opiniões

- **Não perseguir tudo.** O diferencial é responder "fico onde, dado o que quero ver". Painéis móveis, shaders e dezenas de tipos de gráfico não ajudam um turista a decidir.
- **Preço é o buraco.** Sem diária, a recomendação fica incompleta. Caminhos legítimos: programa de afiliados de uma plataforma de reservas, com os termos lidos antes. Pede cadastro e decisão sua. Não coletar anúncios.
- **Fotos automáticas são fracas.** A mais nova pode ser um protesto ou um retrato. Hoje há filtro por título; o certo é escolher à mão uma capa por região (cerca de 90).
- **Gráficos:** manter SVG próprio enquanto forem linha, coluna, matriz e dispersão. Adotar Apache ECharts ou Visx só quando precisar de brushing e grandes volumes. Evitar violino, Sankey e coordenadas paralelas: o público não lê.
- **Rua com imagem:** Mapillary é o primeiro a testar (gratuito com chave, CC BY-SA). Street View cobra por uso: precisa da sua autorização.
- **Linguagem natural:** o modelo local deve só traduzir a frase em roteiro e pesos, e nunca escrever números.
- **Para voltar:** salvar o roteiro e compartilhar com quem viaja junto.

## Três direções visuais a comparar

1. **Instrumento** (atual): escuro, denso, números em destaque.
2. **Revista de viagem:** foto grande, texto editorial, mapa como apoio. Melhor para turista; depende de fotos curadas.
3. **Mapa em tela cheia** com painéis flutuantes recolhíveis. Melhor para explorar; pior no celular.

Recomendo 2 para Hospedar e 1 para a tela de Dados.

## Fases propostas

1. ~~Marcadores sincronizados com a lista, roteiro próprio por busca, salvar e compartilhar~~ feito em 01/12/2026. Ainda não há contorno de região no mapa.
2. Capas curadas; Mapillary; tempo a pé; horários de pico e noite.
3. Preço por afiliado (depende de decisão); datas.
4. Pedido em linguagem natural; painéis de segurança e ambiente com filtro cruzado.
5. Desempenho: medir em rede lenta, depois PMTiles e carregamento sob demanda.

## Capas e tempo a pé (01/12/2026)

Pesquisa no Wikimedia Commons em 16 estações com mais hospedagens (até 200 arquivos por estação): só Trianon-Masp (14), São Joaquim (11) e São Bento (1) tinham foto de 2026, e quase todas de eventos ou pessoas. Escolhidas à mão 12 capas em `src/capas.json`, com autor, data e licença: uma de 2026 (São Bento), as demais de 2024 e 2025. Brigadeiro e outras estações sem foto adequada usam a regra automática ou ficam sem capa. Tempo a pé pelas ruas na matriz, até 2 km. Não feito: imagens de rua (Mapillary pede chave) e tempos em outros horários.

## Rodada de 01/12/2026 (tarde)

- Ícones em perspectiva, que se ligam e desligam: 358 unidades policiais do OSM (só 30 com nome de delegacia; o resto inclui bases da PM e guardas), estações, pontos de ônibus e restaurantes. Agrupados com contagem quando muitos.
- Filtro cruzado: clicar num mês da matriz de calor muda o mapa e o painel de segurança para aquele mês.
- Chuva por mês (ERA5) e PM2,5 (CAMS), via Open-Meteo, até 25/11/2026: estimativas de modelo para um ponto no centro, não medição. O serviço gratuito é para uso não comercial.
- Pedido em frase no modo Hospedar, pelo modelo local granite4.1:8b no Ollama: só escolhe itens de listas fechadas; testado com 12 s de resposta, ignorou corretamente "Torre Eiffel".
- Painel lateral redimensionável no computador.
- Medição: página carrega 16 arquivos e 10,1 MB de dados (tempos.bin 4,2; locais.json 2,1; pois 1,4). Arquivo HTML abre em 2,7 s com rede de 1,5 Mbit/s simulada.

Não feito: painéis arrastáveis e encaixáveis, imagem de rua, preço de diária, trânsito, obras, eventos, vegetação e calor de superfície, PMTiles, novas skills.

## Mobilidade (01/12/2026)

- Removidos os trens e traços animados: pareciam posição real.
- Aba Mobilidade na tela Dados: intervalo programado por linha e hora (GTFS, dia útil), partidas de ônibus por hora, alcance de cada estação em 20, 30 ou 45 min. Tudo é grade programada.
- Legenda e caixa "No mapa" arrastáveis no computador (duplo clique na alça volta ao lugar).
- Tempo real de ônibus depende da chave Olho Vivo da SPTrans; metrô e CPTM não têm posição de trem aberta.

## Pendência aberta

Na aba Mobilidade, estações como Jurubatuba, Granja Julieta e Villa Lobos-Jaguaré alcançam 0% da cidade em 30 min pela matriz R5, o que é improvável. A lista dos de menor alcance foi retirada até investigar a matriz ou a escolha da área de origem.
