# Inventário de dados locais (coleta em 30/11/2026)

Nada é versionado nem publicado. Licenças em [LICENCAS.md](LICENCAS.md). Data de coleta não é data de referência.

| Arquivo em `data/raw/` | Origem | Referência | Licença | SHA-256 |
|---|---|---|---|---|
| `ssp/SPDadosCriminais_2024.xlsx` | ssp.sp.gov.br, `assets/estatistica/transparencia/spDados/` | 2024 | pendente | `b58715efaf1128c971fc5113b5a856cbb29e3e09ece8706e2eec1827fbf10d26` |
| `ssp/SPDadosCriminais_2025.xlsx` | idem | 2025 | pendente | `4ab5b40229d245a0f50b65e74ea9e9b7750bbdb3bff7b02d961d78b9c4143d8c` |
| `ssp/SPDadosCriminais_2026.xlsx` | idem | jan–set/2026 | pendente | `f627d84ea8d95ae9301180d92e267610176b00d58a3eed5f7b1a8cd4e65acbaf` |
| `gtfs/sptrans_gtfs_20261130.zip` | sptrans.com.br, `BaixarGTFS` | arquivos de 29/11/2026 | pendente | `45131f596382030eec6ed740288fe3d6c1f518d6a0a26240947b8cc1a93616cf` |
| `ref/municipio_3550308.geojson` | servicodados.ibge.gov.br, API de malhas | não informada | pendente | `f1bdf75deb96e3f7a990387b2e74cde752ddb8e87eebe448de006e36926bb718` |
| `ref/dc_delegacias.csv` | github.com/JeanBR1993/dadoscrimesp-dados | Censo 2022 | CC BY-SA 4.0 | `9adfb9e287d92064c1bed61c82b4e4226310f39b415d50cd86f08f0b2420a833` |
| `ref/dc_ocorrencias_mensais.csv.gz` | idem | até set/2026 | CC BY-SA 4.0 | `61a8d4ca3c0f66560c0f225b8039909744ed7dcbd8e44e787968ef69eccb938d` |
| `ref/sao-paulo-uf.osm.pbf` | download.openstreetmap.fr, extrato do estado de São Paulo | 29/11/2026 | ODbL | `d2370a0d6cb3c4a3e83970af1df01f5307e9d3bb489375bc94ef28147d7ba0fc` |
| `cnefe/3550308_SAO_PAULO.zip` | ftp.ibge.gov.br, CNEFE do Censo 2022 | Censo 2022 (arquivo de 05/2024) | pendente | `6071947b633a096e093c7a04399ba6b24f8bcfef41b8d034c462cd70dc6fecc3` |
| `fipezap/fipezap-202610-locacao.pdf` | downloads.fipe.org.br | 10/2026 | pendente, direitos reservados | `85e1a92f6f1bf6cc8213a79273388dcacd69e4ba2dcad47cf37afaba9e69b2dd` |

Fora de uso: `ssp/*_2022.xlsx` e `*_2023.xlsx` (excluídos por decisão). O extrato do Sudeste (Geofabrik) foi abandonado e apagado por lentidão.

O extrato do OSM não tem checksum publicado; foi conferido por tamanho (383.087.019 bytes) e leitura completa.

Cobertura, qualidade e limitações de cada camada estão nos registros dos experimentos.

## Celulares subtraídos (30/11/2026)

SSP-SP, `celularesSub/CelularesSubtraidos_<ano>.xlsx`. 2024 e 2025: 325.162 boletins distintos de furto ou roubo na capital; as 86 áreas desenhadas têm dado. Contamos boletins, não aparelhos. 2026: erro de CRC na cópia baixada. Reuso: mesma condição pendente das demais bases da SSP.

## Atualização da SSP (01/12/2026)

Arquivos de 26/11/2026, baixados em `data/raw/ssp_2026_nov/`; ocorrências e celulares até 10/2026. Base anterior guardada em `data/derived/ssp_capital_2026-10.csv`. Nos 12 meses até outubro: furto 237.942, roubo 84.284. Celulares (boletins): 2024 70.351 roubos e 93.144 furtos; 2025 59.486 e 101.808; 2026 até outubro 43.334 e 80.874. O erro de CRC da cópia anterior de 2026 não se repetiu.

Imóveis (ITBI): repositório sem mudança desde 25/10/2026. Aluguel: informe FipeZAP de outubro segue o mais recente; nenhuma fonte aberta por distrito foi encontrada.
