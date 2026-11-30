# urbóptica

Plataforma de inteligência territorial, urbana e imobiliária. Começa por São Paulo.

## Estado
Fase 1B: portões 0 e 1 executados (`docs/RESULTADOS_VALIDACAO.md`); portão 2 em andamento como teste interno. Não avançar ao portão 3 sem o usuário. Não há código de produto.

## Decisões
Registradas em `docs/adr/README.md`. Dossiê Territorial no centro; Descobrir, Entender, Comparar.

## Restrições
- Não usar GeoSampa.
- Não coletar nem usar dado que viole termos ou licença. Anúncios do Termômetro não são usados.
- Não publicar repositório, contratar serviço ou instalar dependência sem autorização.
- Não inventar dado. Dado fictício é identificado e separado.
- Todo indicador mostra fonte, data de referência e limitação.

## Segurança pública
- Sem rótulo "seguro" ou "perigoso" e sem índice único que misture crimes.
- Sem localizar crimes sexuais ou violência doméstica abaixo de distrito. Suprimir contagens pequenas.
- Sem policiamento preditivo.

## Design
Conceito Atlas Vivo: cartografia editorial, mapa protagonista. Evitar aparência de dashboard, excesso de cards, gradientes gratuitos e neon. Respeitar `prefers-reduced-motion`.

## Engenharia
- Módulos com responsabilidade clara, sem abstração antecipada; tecnologia nova exige justificativa.
- Português na documentação e na interface.
- Dados em `data/`, fora do Git, com manifesto de origem e hash.
- CRS: WGS84 na troca, EPSG:31983 para medidas em São Paulo.
