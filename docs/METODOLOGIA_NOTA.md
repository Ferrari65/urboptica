# Metodologia da nota "combina com você"

Implementação em `experiments/P2-atlas-vivo/src/score.ts`, com testes em `tests/score.test.ts`.

## O que é
Medida de adequação de uma área de cerca de 0,7 km² aos pesos da pessoa. Não é qualidade nem segurança do lugar.

## Cálculo
Média ponderada (soma ponderada) de valores de 0 a 1:

| Critério | Valor |
|---|---|
| Destinos | `1 - minutos / (1,25 × máximo)`, com o **pior** destino; acima do máximo a área sai |
| Metrô ou trem | `0,5^(metros a pé / 900)` |
| Serviços | `0,7 × 0,5^(metros / 600) + 0,3 × (1 - e^(-quantidade em 1,2 km / escala))` |
| Menos ocorrências | `1 - posição relativa` em furto, roubo e lesão dolosa; peso zero por padrão |

- **Dado ausente** sai da média e reduz a confiança exibida. Nada mapeado em 2,5 km conta como ausência de dado, não de serviço.
- **Sensibilidade:** 60 sorteios variando cada peso em até 50%, com semente fixa; mostra em quantos a área segue entre as 20 primeiras.
- **Mapa:** cinco classes por quintil, relativas ao pedido atual.

## Por que assim
A versão anterior saturava ("suficiente = 100") e empatava dezenas de áreas. O decaimento é contínuo e explicável.

| Alternativa | Avaliação |
|---|---|
| Soma ponderada (escolhida) | Simples e explicável; permite compensar um item ruim com outro bom |
| Produto ponderado | Penaliza zeros; difícil de explicar |
| TOPSIS | Nota muda quando o conjunto de áreas muda |
| AHP | Exige comparações par a par; cansativo para o público |
| Filtros eliminatórios | Bom complemento: "mercado a no máximo 10 minutos". **Recomendo acrescentar** |

## Limites e o que falta validar
- Meias-distâncias, escalas, o 70/30 e o 1,25 são escolhas minhas, **sem calibração** com pessoas.
- Distâncias partem do nó de rua mais próximo do centro da área.
- Contagem abaixo de 5 ocorrências entra como 2.
- Área habitada é aproximada por áreas com registros; falta população do Censo.
- A soma ponderada não considera correlação entre critérios (serviços costumam andar juntos).
- Sem preço, vegetação, risco ambiental nem acessibilidade.
- Próximo passo: testar com usuários e medir quanto o resultado muda com as constantes, não só com os pesos.
