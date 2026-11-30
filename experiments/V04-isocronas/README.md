# V04: motores de rota e pré-cálculo. Status: APROVADO COM RESSALVAS

Status técnico; GTFS com licença pendente (V01).

- **Objetivo:** escolher como calcular tempo de transporte público e áreas alcançáveis.
- **Dados:** extrato do OSM recortado (172 MB) e GTFS corrigido (V03).
- **Máquina:** Windows 11, Docker com 32 CPUs lógicas e 31 GiB. Contêineres sem rede ou em `127.0.0.1`.
- **Método:** 100 pares entre hexágonos habitados (semente fixa). MOTIS e OTP: mediana de 6 partidas das 8h00 às 8h50; R5: mediana da janela 8h–9h. Caminhada a 1,2 m/s. 02/12/2026.
- **Scripts:** `pairs.py`, `http_bench.py`, `r5_bench.py`, `r5_matrix.py`; Dockerfiles do `osmium` e do R5.

## Resultados

| | MOTIS 2.11.4 | R5 (r5py 1.1.7, jar 7.5.1) | OpenTripPlanner 2.10.0 |
|---|---|---|---|
| Preparar dados | 4 s, pico 2,0 GB | rede em 45–49 s | 66 s, pico 5,8 GB, grafo 320 MB |
| Memória em uso | 143 a 712 MB | pico 13,9 GB na matriz | 2,6 a 2,7 GB |
| Consulta par a par, p50 / p95 | 57 / 116 ms | 2,8 / 3,9 s (por chamada do r5py) | 4,1 / 20,0 s (teto do teste) |
| Falhas em 600 consultas | 0 observadas | não se aplica | 64 |
| Isócrona | paradas alcançáveis, não polígono | matriz entre áreas | API removida nesta versão |
| Pares com tempo | 48 | 49 | 31 |

| Concordância | Pares | Diferença absoluta mediana | Dentro de 20% |
|---|---|---|---|
| MOTIS x R5 | 45 | 3 min | 98% |
| OTP x R5 | 31 | 16 min | 55% |
| MOTIS x OTP | 31 | 15 min | 65% |

Matriz pré-calculada 2.047 × 2.047 (R5): 32 blocos, 4,2 MB no navegador.

## Leitura
- MOTIS e R5 concordam. O OTP ficou cerca de 16 min acima nesta configuração. **Não investiguei a causa**; pode ser configuração minha (janela de busca, frequências), e não um defeito do motor.
- O R5 par a par é lento por criar uma matriz a cada chamada; é feito para lotes.

## Contra as metas do plano
| Meta | Situação |
|---|---|
| p95 ≤ 2 s ou matriz com leitura ≤ 100 ms | cumprida pela matriz (leitura de um byte no navegador) e pelo MOTIS |
| Pico ≤ 8 GB em operação | cumprida por MOTIS; a **geração** da matriz no R5 passou (13,9 GB) |
| 20 trajetos conferidos manualmente, ≥ 85% dentro de 20% | **não feita**. Concordância entre motores não prova acerto |

## Não avaliado
Bicicleta, automóvel, acessibilidade para cadeira de rodas, isócrona em polígono, atualização em produção.

## Recomendação
R5 para gerar matrizes fora do ar; MOTIS quando houver consulta ao vivo ou bicicleta e carro; não seguir com o OTP, salvo necessidade que só ele atenda. Caminhada no navegador, como já feito.
