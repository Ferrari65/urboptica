# Registro de decisões (ADRs)

Formato: contexto, decisão, consequências. Decisões novas são acrescentadas; as antigas são marcadas como substituídas, não apagadas.

## ADR-001: o endereço é o centro (aceita, 30/11/2026)
- **Contexto:** seis módulos paralelos diluem o produto.
- **Decisão:** Dossiê Territorial no centro; navegação Descobrir, Entender, Comparar. Os seis módulos permanecem na visão e entram como funcionalidades e camadas.
- **Consequências:** todo dado precisa responder a "o que isso diz sobre este lugar?".

## ADR-002: MVP sem anúncios e sem trânsito em tempo real (aceita, 30/11/2026)
- **Contexto:** limites de licença, custo e técnica.
- **Decisão:** fora do MVP; contratos de dados preparados para recebê-los. IA, ML e previsões também ficam para depois.
- **Consequências:** contexto de preço vem de fontes públicas. Nenhuma coleta que viole termos.

## ADR-003: desenvolvimento individual por portões (aceita, 30/11/2026)
- **Decisão:** fases com entregáveis e critérios; sem carga horária fixa.
- **Consequências:** priorizar poucas peças para manter.

## ADR-004: repositório Git próprio (aceita, 30/11/2026)
- **Contexto:** a pasta estava dentro do repositório com raiz no `Desktop`, que a ignora pela regra `*` e tem remoto próprio.
- **Decisão:** repositório local em `HABITAT`, branch `main`, sem remoto.
- **Consequências:** o repositório pai não foi alterado. Publicação só com autorização.

## ADR-005: Atlas Vivo como conceito (aceita como ponto de partida, 30/11/2026)
- **Decisão:** identidade final só após referências e protótipos (P2).

## Em aberto (dependem dos spikes)
Motor de rotas (V04), deck.gl (V06), PostGIS e pré-cálculo (V08), geocodificador (V05), unidade espacial da segurança (V02). A stack descrita na avaliação estratégica é **proposta**, não decisão.

## ADR-006: janela de dados criminais 2024–2026 (aceita, 30/11/2026)
- **Decisão (pedido do usuário):** usar 2024, 2025 e 2026.
- **Consequências:** 33 meses; sem janela de 36 meses nem tendência longa.

## ADR-007: licença pendente bloqueia publicação (aceita, 30/11/2026)
- **Decisão:** fonte sem licença clara pode ser testada internamente e não entra no produto.

## ADR-008: tendência criminal não usa pontos mapeados (proposta)
- **Contexto:** a cobertura de coordenadas sobe de 80% para 87% em 2026.
- **Decisão proposta:** comparar períodos pelo total da circunscrição; hexágono apenas descritivo. Ver V02.

## ADR-009: R5 para pré-cálculo, MOTIS para consulta ao vivo (aceita em caráter provisório, 30/11/2026)
- **Contexto:** V04. MOTIS e R5 concordam; o OpenTripPlanner ficou lento e divergente nesta configuração.
- **Decisão:** matriz com R5; MOTIS quando for preciso servidor, bicicleta ou carro; OTP fora.
- **Consequências:** falta conferência manual de trajetos; revisar se o OTP for reconfigurado.
