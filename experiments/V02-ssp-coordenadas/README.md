# V02: coordenadas da SSP-SP. Status: APROVADO COM RESSALVAS

Status técnico apenas; a publicação depende do V01.

- **Objetivo:** saber em que resolução cada tipo criminal pode ser exibido.
- **Dados:** SSP-SP 2024 a 2026 (jan–set), município de São Paulo; malha do IBGE; delegacias e série mensal do dadoscrimesp (conferência); estações do GTFS.
- **Execução**, na raiz do projeto, depois do V03 (usa `data/derived/gtfs_unzip`):
  ```bash
  .venv/Scripts/python experiments/V02-ssp-coordenadas/ingest.py data/raw/ssp data/derived/ssp_capital.csv
  .venv/Scripts/python experiments/V02-ssp-coordenadas/analyse.py data/derived/ssp_capital.csv data/raw/ref/municipio_3550308.geojson - data/tools/duckdb_ext data/derived/v02
  .venv/Scripts/python experiments/V02-ssp-coordenadas/extra.py
  ```
- **Recursos:** conversão 375 s; análise em segundos. Pico de memória **não medido**. Custo zero.

## Resultados

**Esquema muda entre anos.** Há nomes de colunas diferentes (inclusive a grafia `CIRCUNCRIÇÃO` em 2024 e 2025) e `DESCR_TIPOLOCAL` não existe em 2024.

**Cobertura.** 1.276.051 registros; 1.044.492 (81,9%) dentro do município.

| Ano | No município | Coordenada zero | Ausente |
|---|---|---|---|
| 2024 | 80,1% | 8,0% | 11,8% |
| 2025 | 80,2% | 10,3% | 9,4% |
| 2026 | 86,7% | 10,7% | 2,4% |

Comparar contagens **mapeadas** entre 2025 e 2026 pode produzir alta artificial.

**Por tipo (% no município em 2024 / 2025 / 2026).** Furto 79/81/90; roubo 88/88/94; furto de veículo 85/85/92; lesão dolosa 51/51/55; homicídio doloso 67/73/66; estupro 0/0/0. Hora preenchida: 64% a 67%.

**Reconciliação.** Seis categorias em três anos: diferença máxima de 0,06% contra a série do dadoscrimesp. É fonte secundária derivada da própria SSP, não uma conferência independente nem contra o painel oficial.

**Repetições por BO.** 24 linhas repetidas (mesmo BO, delegacia e natureza) no período. Nada foi removido.

**Pontos repetidos.** 1.193 pontos têm 50 ou mais registros e somam 114.888 (11% dos mapeados). Coordenada repetida não é duplicata. Os 500 maiores, por regras aplicadas em ordem:

| Marcação | Pontos | Registros | Leitura |
|---|---|---|---|
| 20 ou mais números prediais no mesmo ponto | 284 | 39.196 | hipótese: aproximação por via ou trecho |
| Mesmo logradouro, sem outra pista | 120 | 18.047 | **não explicado**, só marcado |
| Até 150 m de estação de trilhos | 87 | 13.327 | proximidade não prova a causa |
| Sem marcação | 4 | 461 | |
| Até 3 casas decimais | 3 | 896 | baixa precisão |
| Muitas ruas no mesmo ponto | 1 | 199 | hipótese: valor padrão (181 ruas) |
| Até 60 m de delegacia | 1 | 91 | delegacias não explicam o empilhamento |

Meta de 90% "explicados ou marcados": 99% marcados, 75% com alguma hipótese de causa. Revisão manual, hospitais, shoppings e terminais de ônibus **não foram feitos** (download do OSM interrompido).

**H3, últimos 12 meses:** células com registro que ficam abaixo de 5 e seriam suprimidas.

| Tipo | res 8 | res 9 |
|---|---|---|
| Furto | 11% | 22% |
| Roubo | 12% | 40% |
| Furto de veículo | 17% | 66% |
| Lesão dolosa | 18% | 78% |
| Roubo de veículo | 59% | 94% |
| Roubo de carga | 88% | 98% |
| Tentativa de homicídio | 99% | 100% |
| Homicídio e latrocínio | 100% | 100% |

**Denominador** (roubos, 12 meses, 86 de 94 delegacias casadas). Contagem contra taxa por morador: correlação de postos 0,62; 7 áreas em comum no top 10; 30 áreas mudam 20 posições ou mais; maior mudança de 66.

**Números pequenos** (homicídio). Bayes empírico reduz o intervalo de 0–22,9 para 1,9–7,6 por 100 mil; 52 das 86 áreas têm menos de 5 casos.

## Metodologia proposta
- H3 resolução 8 só para furto, roubo, furto de veículo e lesão dolosa, com supressão abaixo de 5. Lesão dolosa com aviso de cobertura (55%).
- Roubo de veículo, carga, homicídio, tentativa, latrocínio e crimes sexuais: circunscrição ou maior.
- Não ordenar áreas. Mostrar contagem e taxa juntas e avisar que a conclusão muda com o denominador.
- Registros em pontos marcados entram nos totais, com selo de precisão baixa; não são deslocados nem redistribuídos.
- Confiança, a calibrar: **insuficiente** com menos de 5; **baixa** com metade ou mais em pontos marcados ou cobertura do tipo abaixo de 60%; **média** com cobertura de 60% a 85%; **alta** acima disso.

## Limitações
Sem população circulante, sazonalidade ou período do dia; subnotificação não quantificada; malha do IBGE com licença pendente; 33 meses não permitem janela de 36.

## Alternativas avaliadas
Só circunscrição (mais robusto, menos útil). Mapa de calor por pontos (rejeitado: reproduz o empilhamento).
