# HABITAT: visão do produto

Consolidação do briefing original e das decisões posteriores. Em caso de conflito, valem as decisões em [adr/](adr/README.md).

## Objetivo

**HABITAT, descubra o melhor lugar para viver.** Plataforma de inteligência urbana, territorial, imobiliária e de segurança pública, começando por São Paulo e preparada para outras cidades do Brasil e do exterior.

Integrar dados imobiliários, territoriais, econômicos, ambientais, demográficos, criminais e de mobilidade, transformando informação fragmentada em inteligência geográfica acessível à população.

Deve ser um produto real, útil, consultado e compartilhado, com potencial de se tornar uma startup e referência brasileira em inteligência territorial. Não é um visualizador de mapas, um painel convencional nem um projeto de portfólio.

## Perguntas que o produto deve responder

- Onde consigo morar pagando até R$ 2.000 e a menos de 30 minutos do trabalho?
- Quais bairros têm mais árvores e acesso ao metrô?
- Quanto custa de fato morar neste endereço?
- Quantos roubos, furtos e homicídios foram registrados aqui, e como evoluíram?
- Quais regiões têm melhor infraestrutura dentro do meu orçamento?
- Quanto tempo gastaria por dia no deslocamento?
- Onde seria interessante abrir uma cafeteria?
- Quais regiões mostram tendência de desenvolvimento imobiliário?
- Que obras públicas e estações de metrô estão previstas aqui?
- Como este bairro mudou nos últimos anos?
- Onde consigo morar sem carro?
- Quais regiões são mais sujeitas a alagamento?
- Como se comparam dois endereços em preço, infraestrutura, segurança, mobilidade e ambiente?

## Organização

O **Dossiê Territorial** de um endereço é o centro. A navegação se divide em **Descobrir**, **Entender** e **Comparar** (ADR-001). Os seis módulos entram progressivamente como funcionalidades e camadas.

| Módulo | Escopo |
|---|---|
| Living | Imóveis, preço por m², condomínio, IPTU, custo total, histórico, serviços próximos, áreas verdes, riscos, internet, favoritos, alertas, recomendação por pesos do usuário |
| Mobility | Ônibus, metrô e trem, trânsito, rotas multimodais, isócronas de 15 a 60 min pela rede real, custo de transporte, caminhabilidade, acessibilidade |
| Safety | Categorias oficiais de crime, hexágonos, séries históricas, comparações, sazonalidade, relatórios |
| Business | Estabelecimentos, concorrência, densidade, perfil socioeconômico, áreas de influência, zoneamento, viabilidade |
| Invest | Preços anunciados e de transações, oferta, comparação, estimativas e tendências com incerteza |
| Future | Obras, expansão do transporte, mudança de uso do solo, imagens históricas, cenários, com estágio de cada projeto |

Complementos: Dossiê exportável em PDF e compartilhável por link; assistente em linguagem natural que chama funções definidas, sem SQL livre, e que não é necessário para o produto funcionar.

## Premissas

### Dados
- Reais, com fonte, data de referência, qualidade, limitações e licença visíveis.
- Nada inventado. Dado fictício, se houver, é identificado e separado.
- Sem coleta que viole termos de uso ou contorne bloqueios.
- Licença pendente impede publicação (ADR-007).
- Sem GeoSampa como dependência.
- Data de coleta não é data de atualização; dado mensal ou anual não é tempo real.
- Uma fonte fora do ar não derruba os outros módulos.
- Preço anunciado não é preço negociado.

### Segurança pública
- Sem rótulo "seguro" ou "perigoso" e sem avaliação só pela quantidade absoluta.
- Considerar população, tipo de crime, tempo, qualidade da coordenada, subnotificação, concentração artificial e incerteza.
- Não inventar coordenadas, não expor vítimas, suprimir contagens pequenas.
- Sem policiamento preditivo ou previsão individual.

### Previsões
Só com dados reais suficientes, validação temporal e espacial, métricas e intervalos. Caso contrário, análise descritiva.

### Design e experiência
- Mapa protagonista; identidade própria; aparência premium; movimento que ajuda a entender.
- Rápido e claro no uso diário; funciona em celular intermediário (6 GB de RAM) e conexão 4G.
- Teclado, contraste, daltonismo, redução de movimento e alternativas em texto.
- Efeitos nunca alteram o significado dos dados.

### Engenharia e negócio
- Arquitetura modular e simples; tecnologia entra com justificativa medida.
- Testes, segurança, LGPD, observabilidade, documentação e decisões registradas.
- Baixo custo inicial; nada pago sem autorização.
- Desenvolvimento individual com apoio de agentes, por portões com critérios.

## Fontes consideradas
Estado de cada uma em [API_AUDIT.md](API_AUDIT.md) e [LICENCAS.md](LICENCAS.md). Territoriais (Urbis, OSM, Overture, IBGE, ObservaSampa, Ipea); segurança (SSP-SP e complementares); imóveis (ITBI, FipeZAP, Banco Central, feeds autorizados); mobilidade (SPTrans, GTFS, TomTom, HERE, CET); serviços (CNES, INEP, Anatel, SINISA, CNPJ); ambiente (MapBiomas, DataGeo, Copernicus, Cemaden, GeoSGB); obras (Obras Abertas, Metrô, Gestão Urbana, Transferegov).

## Fora do primeiro MVP
Anúncios, trânsito em tempo real, IA, machine learning, previsões e recomendações personalizadas (ADR-002). A arquitetura deve poder recebê-los.
