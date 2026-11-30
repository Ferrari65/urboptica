# V03: GTFS da SPTrans. Status: APROVADO COM RESSALVAS

Status técnico apenas; a publicação depende do V01.

- **Objetivo:** saber se o feed serve para calcular acessibilidade.
- **Dados:** download de 30/11/2026 (hash no inventário).
- **Execução**, na raiz do projeto (Git Bash, com `MSYS_NO_PATHCONV=1`):
  ```bash
  .venv/Scripts/python experiments/V03-gtfs/fix_shapes.py data/raw/gtfs/sptrans_gtfs_20261130.zip data/derived/sptrans_gtfs_fixed.zip
  W=$(pwd -W)
  docker run --rm --network none --memory 6g -v "$W/data/tools:/tools:ro" -v "$W/data/derived:/in:ro" -v "$W/data/derived/gtfs-report-fixed:/out" eclipse-temurin@sha256:d77e090ae1f6970c047b443c6f0a6c1358b0426d44432bb5a7753408cd43de0d java -Xmx4g -jar /tools/gtfs-validator-8.0.1-cli.jar -i /in/sptrans_gtfs_fixed.zip -o /out -c br -svu
  .venv/Scripts/python experiments/V03-gtfs/analyse.py data/derived/sptrans_gtfs_fixed.zip data/derived/gtfs_unzip
  ```
  `fix_shapes.py` não sobrescreve: remova a saída anterior antes de repetir.
- **Recursos** (feed original): validação 5,1 s, 36 s com o contêiner, pico de 1,18 GB. Custo zero.

## Resultados
- Original: um tipo de **erro**, `equal_shape_distance_diff_coordinates` (112.469 ocorrências), e 11 tipos de aviso.
- Sem o campo opcional `shape_dist_traveled`: **zero erros** e 10 tipos de aviso, entre eles uma viagem inutilizável (`626A-10-1`) e paradas longe do traçado (uma a 4 km, CPTM L12).
- 2.268 viagens, **todas** em `frequencies.txt`: o feed informa intervalos, não horários. Os tempos serão estimativas.
- Metrô e CPTM presentes.
- **L6:** dias úteis, 10h–15h no feed, compatível com a operação assistida noticiada ([Cittamobi](https://www.cittamobi.com.br/blog/mapa-do-metro-sp-as-linhas-de-2026-e-o-trecho-de-onibus/)).
- **L17:** dias úteis, cerca de 9h–16h no feed; o [DGABC](https://www.dgabc.com.br/Noticia/4371258/linha-17-ouro-do-metro-de-sao-paulo-segue-paralisada-entenda-situacao), de 28/11/2026, cita 6h–22h de segunda a sábado. **Divergência em aberto.**

## Não feito
Comparação de 20 horários com publicações oficiais e confirmação oficial de L6 e L17.

## Alternativas e recomendação
Recalcular as distâncias em vez de removê-las, se algum motor precisar (verificar no V04). Usar o feed corrigido no V04, com percentis numa janela de partida, e tratar a L17 como incerta.
