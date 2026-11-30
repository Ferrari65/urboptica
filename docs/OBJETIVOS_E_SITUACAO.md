# Objetivos da validação e situação (30/11/2026)

Diretrizes do usuário na aprovação do plano. Esta é a referência para cobrar cada entrega.

**Diretriz principal:** produto comercial real, com confiabilidade científica, qualidade de engenharia, excelência visual e viabilidade financeira. Decisões por evidência, com questionamento e alternativas, não por preferência de tecnologia.

Situação: **feito**, **parcial** ou **pendente**.

| # | Objetivo | Situação | Onde está ou o que falta |
|---|---|---|---|
| 1 | Portões em ordem; limites são metas revisáveis, sem afrouxar para aprovar | Feito | [PLANO_VALIDACAO.md](PLANO_VALIDACAO.md) |
| 1 | Cada prova registra objetivo, método, ambiente, versões, dados, esperado e obtido, memória, CPU, tempo, limites, custo, alternativas, recomendação, evidência e status | Parcial | V01 a V03 não registram todos os campos; memória e CPU do V02 não medidos |
| 2 | Referência: Android intermediário, 6 GB, Full HD+, Chrome, Wi-Fi e 4G; emulação primeiro, aparelho depois | Pendente | Só foi visto em tela de 390 px, sem limitar CPU ou rede |
| 3 | GTFS Validator, DuckDB Spatial e H3 isolados, de fonte oficial, versões fixas, comandos documentados | Feito | [experiments/README.md](../experiments/README.md) |
| 3 | Revisar licença e conteúdo das skills; GSAP desativado | Feito | [SKILLS_AND_PLUGINS.md](SKILLS_AND_PLUGINS.md) |
| 4 | Comparar MOTIS, OpenTripPlanner, R5 e pré-cálculo; avaliar arquitetura híbrida | Parcial | Em execução (V04), ainda sem relatório |
| 5 | deck.gl e PostGIS só com benefício concreto; comparar alternativas simples e CDN | Pendente | Portão 3. O protótipo usa só MapLibre e arquivos estáticos |
| 6 | CNEFE e outras fontes abertas: precisão, cobertura, numeração, CEP, duplicidade, licença, busca, reversa, expansão | Parcial | CNEFE baixado; avaliação não iniciada; licença pendente |
| 7 | Repetidos não são duplicatas; investigar causas; não inventar nem redistribuir | Parcial | V02. Falta revisão manual de 50 pontos e pontos de interesse do OSM |
| 7 | Cada camada com origem, atualização, cobertura, qualidade, limites e licença | Feito no protótipo | Tela **Fontes**; falta no produto, que ainda não existe |
| 8 | Análise de concorrentes na prática | Pendente | `ANALISE_CONCORRENTES.md` ainda não existe |
| 8 | Direção visual com identidade própria, Atlas Vivo como referência reversível | Parcial | [DIRECAO_VISUAL.md](DIRECAO_VISUAL.md); sem estudo de referências |
| 9 | Commits pequenos, ADRs, documentação, segredos fora, experimentos isolados, repositório só local | Feito | Sem remoto |
| 10 | Pedir autorização para custo, destruição, mudança global, risco de licença, publicação, exposição ou decisão difícil de reverter | Em vigor | Serviços só em `127.0.0.1` |
| 11 | Documentos de histórico | Parcial | Faltam concorrentes |
| Final | Apresentar portões 0 e 1 antes do 2 | Feito | [RESULTADOS_VALIDACAO.md](RESULTADOS_VALIDACAO.md) |
