# HABITAT: plano de validação técnica (Fase 1B)

Status: aprovado em 30/11/2026. Portões 0 e 1 executados; ver [RESULTADOS_VALIDACAO.md](RESULTADOS_VALIDACAO.md).

Organização por entregáveis e portões, sem prazo fixo. Os limites numéricos são metas propostas, não medições; ajustá-los antes de executar, nunca depois de ver o resultado.

## Objetivo

Decidir com números se o dossiê pode ser construído de forma lícita, correta, rápida e barata.

## Contestações ao pedido

1. **15 testes não têm o mesmo peso.** Licenças, coordenadas e isócrona podem derrubar o produto. deck.gl e cache só ajustam a solução.
2. **A comparação MOTIS x OTP está incompleta.** Incluir **R5 (via r5py)**, feito para análise de acessibilidade, com percentis de tempo numa janela de partida. Capacidades dos três a confirmar na documentação.
3. **Isócrona ao vivo pode ser desnecessária.** Testar também uma matriz pré-calculada de tempos entre células H3. Se servir, o servidor fica quase estático.
4. **PostGIS deve se justificar.** Comparar com arquivos pré-processados nas consultas do dossiê.
5. **deck.gl não precisa entrar por padrão.** Camadas nativas do MapLibre são a linha de base; deck.gl entra se vencer.
6. **Geocodificação:** avaliar o CNEFE do Censo 2022 (IBGE) como base de endereços. Disponibilidade e qualidade a verificar.

## Regras

- Código de spike em `spikes/<id>/`, descartável, fora do produto.
- Dados em `data/` (não versionado), com origem, data, URL e SHA-256 em manifesto versionado.
- Serviços em Docker com versões fixadas. Nova dependência é justificada no relatório do spike.
- Cada spike termina com relatório (método, números, limites) e, se decidir algo, um ADR.
- Máquina e rede registradas em cada medição. Cinco repetições; reportar mediana e p95.
- Nenhum endereço pessoal em amostras ou em serviços externos.

## Ordem e dependências

```
Portão 0  V01 licenças
Portão 1  V02 coordenadas SSP   V03 GTFS            (paralelos)
Portão 2  V04 isócronas (V03)   V05 geocodificação
Portão 3  V06 mapa              V07 PMTiles (V06)   V08 PostGIS (V02)
Portão 4  V09 cache  V10 celular  V11 custo  V12 expansão
Paralelo  P1 concorrentes       P2 referências e direção de arte
```

## Spikes

### V01. Licenças (cobre o item 11)
- **Objetivo:** saber o que pode ser armazenado, exibido, derivado, redistribuído e vendido.
- **Ferramentas:** leitura dos termos oficiais; registro em `LICENCAS.md` com URL, data de leitura e trecho.
- **Escopo:** SSP-SP, SPTrans (GTFS e Olho Vivo), OSM/ODbL, Overture, Urbis, IBGE, ITBI, CNES, INEP, MapBiomas, fontes e tiles.
- **Aprovação:** cada fonte do MVP classificada em permitida, condicionada ou proibida, com evidência. Nenhuma "a confirmar" no MVP.
- **Risco:** termos ausentes. Mitigação: pedido via Lei de Acesso à Informação, que você envia; eu redijo.
- **Entregável:** `LICENCAS.md`. Não é parecer jurídico; antes de cobrar por algo, consultar advogado.

### V02. Coordenadas e pontos sobrepostos da SSP (itens 9 e 10)
- **Objetivo:** saber em que resolução cada tipo criminal pode ser exibido.
- **Ferramentas:** Python, DuckDB Spatial, H3; limites do Urbis ou IBGE.
- **Método:** 2024–2026 (ADR-006); validar contra o polígono real do município (o perfil atual usou um retângulo); comparar coordenada com circunscrição, bairro e logradouro. Nos 500 pontos mais repetidos, testar proximidade de delegacias, estações, terminais, shoppings, hospitais e centroides de vias. Revisar amostra manual.
- **Aprovação:** ≥90% dos registros empilhados do topo explicados ou marcados; matriz tipo x ano x qualidade; esquema estável ou diferenças mapeadas; totais reconciliados com os dados mensais oficiais, divergência explicada.
- **Risco:** coordenadas inviáveis para hexágonos. Alternativa: distrito ou delegacia.
- **Entregáveis:** relatório de qualidade e `CRIME_DATA_METHODOLOGY.md`.

### V03. GTFS (item 8)
- **Ferramentas:** MobilityData GTFS Validator, DuckDB.
- **Aprovação:** zero erro bloqueante ou correção reprodutível; metrô e CPTM presentes; situação operacional de L6 e L17 confirmada; 20 horários comparados com publicações oficiais; efeito de `frequencies.txt` documentado.
- **Risco:** o horário planejado diverge da operação. O produto deve dizer "tempo programado".

### V04. Isócronas: MOTIS x OTP x R5 (itens 6 e 7)
- **Ferramentas:** os três motores em Docker, extrato Geofabrik recortado, GTFS validado.
- **Método:** 30 origens (centro e periferias), 3 horários, 15/30/45/60 min; 100 pares com destino. Mesmos parâmetros de caminhada.
- **Métricas:** construção do grafo, memória, p50/p95 por isócrona, sobreposição das áreas (IoU), diferença de tempo entre motores, qualidade do polígono, manutenção e licença.
- **Aprovação:** p95 ≤ 2 s (ou matriz pré-calculada com leitura ≤ 100 ms); pico de memória ≤ 8 GB em operação; 20 trajetos conferidos manualmente, ≥ 85% dentro de ±20%, com a referência declarada.
- **Risco:** não há verdade absoluta. Conferência manual em ferramentas públicas, sem extração automatizada.
- **Entregável:** tabela comparativa e ADR do motor.

### V05. Geocodificação (item 5)
- **Candidatos:** busca própria em PostGIS (`pg_trgm`) sobre CNEFE, Urbis e OSM; Nominatim; Pelias só se os dois falharem.
- **Método:** 300 endereços públicos estratificados (equipamentos do CNES e escolas), com erros de digitação, abreviações e CEP. Evitar avaliar um candidato com a mesma base que o alimenta.
- **Aprovação:** ≥ 90% a até 100 m; falso positivo confiante ≤ 2%; p95 ≤ 300 ms; resultado informa precisão (porta, via, bairro).
- **Observação:** o Nominatim público restringe autocompletar; não usá-lo em produção.

### V06. MapLibre e deck.gl (itens 1 e 2)
- **Ferramentas:** MapLibre GL JS 6, deck.gl 9.4, Vite, Playwright, DevTools.
- **Método:** compatibilidade das duas bibliotecas; 10 mil, 100 mil e 1 milhão de pontos; hexágonos H3 com transição temporal; nativo contra deck.gl; ciclo de montar e desmontar para vazamento.
- **Aprovação:** ≥ 50 fps em desktop e ≥ 30 fps no celular de referência no cenário do produto (H3, não 1 milhão de pontos brutos); memória estável após 20 ciclos; JS inicial do app ≤ 450 KB gzip.
- **Risco:** incompatibilidade com ESM do MapLibre 6. Alternativas: só camadas nativas, ou fixar versão anterior com justificativa.

### V07. PMTiles (item 3)
- **Ferramentas:** Planetiler ou tippecanoe em Docker; armazenamento local com HTTP range.
- **Aprovação:** mapa-base e camadas temáticas da cidade gerados de forma reprodutível; tile p95 ≤ 100 ms local; tamanho e tempo de geração registrados; atribuição visível.

### V08. PostGIS (item 4)
- **Consultas:** o que existe numa isócrona; ocorrências agregadas em raio; distrito e zoneamento de um ponto; comparação de três lugares.
- **Aprovação:** dossiê completo p95 ≤ 800 ms com cache frio, planos com `EXPLAIN (ANALYZE, BUFFERS)`; comparação com DuckDB ou pré-cálculo registrada. CRS métrico: EPSG:31983.

### V09. Cache (item 12)
- **Método:** definir chave, validade e invalidação por camada (tiles, isócrona, dossiê), com versão do dado na chave.
- **Aprovação:** taxa de acerto simulada e latência medidas. Redis só entra se o cache HTTP e de processo não bastarem.

### V10. Celular (item 14)
- **Depende de você:** um aparelho Android intermediário. Emulação no Playwright não substitui aparelho real.
- **Aprovação:** LCP ≤ 2,5 s e INP ≤ 200 ms em 4G simulado; mapa utilizável por toque; dossiê legível sem o mapa; `prefers-reduced-motion` respeitado.

### V11. Custos (item 13)
- **Método:** a partir de memória, disco, CPU e banda medidos; cenários de 1 mil, 10 mil e 100 mil usuários mensais; preços oficiais datados.
- **Aprovação:** MVP em até US$ 100/mês no cenário de 10 mil, ou explicação e alternativa. Nada contratado sem autorização.

### V12. Expansão (item 15)
- **Cidades de teste:** Rio de Janeiro, Belo Horizonte e Fortaleza.
- **Aprovação:** matriz cidade x camada (existe, qualidade, licença, formato); separação entre camadas nacionais e locais; contrato do adaptador de cidade.
- **Risco:** segurança pública não comparável entre estados.

## Metodologia de segurança a investigar (dentro de V02)

| Tema | Teste |
|---|---|
| Denominador | População residente (Censo 2022), população circulante (Pesquisa Origem e Destino do Metrô, a verificar), extensão de vias; mostrar quanto o resultado muda com cada um |
| Números pequenos | Suavização bayesiana empírica e intervalo; supressão |
| Tipologia | Nunca somar tipos num índice único |
| Tempo | 12 meses, sazonalidade, mesmo período do ano anterior; período do dia só com cobertura informada |
| Concentração artificial | Marcação vinda de V02 |
| Subnotificação | Não corrigir com fator inventado; levantar pesquisas de vitimização e declarar o viés |
| Confiança | Selo alto, médio, baixo ou insuficiente, com regras publicadas |
| Território | H3 contra distrito: testar o efeito da unidade escolhida |

**Aprovação:** o mesmo lugar não muda de conclusão por escolha arbitrária sem que a tela avise; textos revisados contra linguagem estigmatizante.

## P1. Concorrentes na prática
Playwright, uso manual, sem coleta de dados e sem criar contas. Roteiro igual (um endereço público, um destino) em Rua Segura, BairroSafe, Mapa de Crimes, Termômetro, um portal imobiliário e Walk Score ou similar.
**Entregável:** `COMPETITOR_ANALYSIS.md` com capturas, lacunas e três oportunidades testáveis.

## P2. Referências e direção de arte
Estudar cartografia editorial e produtos geográficos; registrar o que aprender, sem copiar. Montar três variações do **Atlas Vivo** sobre o mesmo recorte real (depende de V06).
**Aprovação:** você escolhe após ver no navegador; contraste AA; legenda legível em daltonismo.
**Entregável:** `CREATIVE_DIRECTION.md` e protótipo em `/lab`.

## Preparação para o futuro (sem implementar)

Só contratos, nada de código antecipado: toda observação tem fonte, licença, data de referência, data de coleta e qualidade; adaptadores por fonte e por cidade; anúncios, trânsito, modelos e IA entram como módulos que consomem esses contratos.

## Portão de saída

Seguir para o desenvolvimento se V01 a V04 passarem. Se V02 falhar, segurança vira indicador por distrito. Se V04 falhar, rever motor ou pré-cálculo antes de qualquer interface. Se V01 bloquear a SSP, o MVP sai sem a seção de segurança até haver autorização.

## O que preciso de você
1. Aprovar ou ajustar o plano e os limites.
2. Informar o aparelho para V10 e a memória RAM do computador, se preferir que eu não a leia.
3. Autorizar, por lote, as imagens Docker e dependências de cada portão.
