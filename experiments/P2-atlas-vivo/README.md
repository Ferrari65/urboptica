# P2: estudo visual Atlas Vivo

Protótipo descartável, **somente local**. Não publicar: usa fontes com licença pendente (SSP-SP, SPTrans, IBGE).

```bash
# na raiz do projeto, com os dados dos experimentos V02 e V03
.venv/Scripts/python experiments/P2-atlas-vivo/build_data.py
cd experiments/P2-atlas-vivo
npm install
npm run dev      # http://127.0.0.1:5190
```

## O que é real
Linhas e estações de metrô e CPTM e intervalos programados (GTFS), ocorrências agregadas em H3 (SSP-SP, últimos 12 meses), limite do município (IBGE) e mapa-base (OpenFreeMap, OpenMapTiles, OpenStreetMap). Não há dado fictício.

## O que não existe ainda
Busca por endereço (só estações), isócronas, serviços, preços e relatório.

## Serviços externos
Tiles do OpenFreeMap e fontes do Google Fonts. O OpenFreeMap declara uso comercial permitido, sem limite e sem SLA, com atribuição obrigatória; os termos completos não foram lidos.

## Linguagem visual
Segue a do projeto MAPA_METOS: mapa em tela cheia, painéis de vidro, trilho de ferramentas, indicador no topo, marcadores com volume e série mensal. Ícones Lucide copiados de lá (`src/icons/LICENSE`). Estilos: Noite (padrão), Carta e Maquete. Sem imagem de satélite: a licença de uso não foi verificada.

A série mensal mostra a cidade inteira, com registros com e sem coordenada, e não anima o mapa (ADR-008).

## Pendências
Teste de acessibilidade, medição de desempenho e de memória, legenda recolhível no celular, tipografia própria no mapa (hoje Noto Sans).
