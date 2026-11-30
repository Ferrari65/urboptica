# V05: geocodificação com o CNEFE. Status: APROVADO COM RESSALVAS

Status técnico; a publicação depende da licença do IBGE (pendente).

- **Objetivo:** buscar endereço, CEP e rua, e achar o endereço de um ponto, sem API comercial.
- **Método:** índice estático gerado do CNEFE e busca em TypeScript no navegador (sem servidor).
- **Dados:** CNEFE do Censo 2022, município de São Paulo, 5.689.391 registros.
- **Execução**, na raiz:
  ```bash
  .venv/Scripts/python experiments/V05-geocodificacao/build_index.py
  .venv/Scripts/python experiments/V05-geocodificacao/gold.py 20261130
  node --experimental-strip-types experiments/V05-geocodificacao/avaliar.ts
  ```
- **Índice:** 56.681 ruas por distrito, 2.311.357 números, 46.726 CEPs; 133 MB em arquivos, gerados em 12 s. O navegador baixa a lista de ruas (4,3 MB sem compressão) e só os blocos que usa.
- **Custo:** zero. Pico de memória não medido.

## Avaliação
Cinco amostras de 300 endereços do OpenStreetMap (sementes 20261130, 7, 99, 2024 e 5), independentes do CNEFE.

| Critério do plano | Meta | Obtido |
|---|---|---|
| Primeiro resultado a até 100 m | ≥ 90% | 90,3% a 97,0% (cumprido) |
| "Exato" que erra mais de 300 m | ≤ 2% | 0,7% a 3,7% (**falhou em uma amostra**) |
| p95 da busca, em Node com arquivos locais | ≤ 300 ms | 7 a 10 ms |
| Encontrou algum resultado | | 98,7% a 99,3% |

No navegador, a primeira busca levou 848 ms em servidor local; rede lenta não foi medida.

A primeira versão fez 84,7% a até 100 m. Duas mudanças de ordenação foram feitas olhando a primeira amostra; as demais amostras servem de conferência. "Falso positivo confiante" foi definido como mais de 300 m, o que o plano não fixava.

## Limitações
- A referência do OSM também pode estar errada.
- Nomes sem acento, como vêm do CNEFE.
- Não há busca por nome de local (shopping, hospital) nem por bairro.
- O significado dos níveis de coordenada (`NV_GEO_COORD`) foi assumido: o dicionário `.xls` não foi lido.
- Geocodificação reversa só testada quanto a existir resposta (99,7% a 100%), não quanto à distância.

## Alternativas
| Fonte | Avaliação |
|---|---|
| OpenStreetMap | Licença clara (ODbL), cobertura de números muito menor; 113 mil pontos com número na região. Bom complemento para nomes de lugares |
| Urbis `logradouros-geoinfo` | CC BY-SA; só vias, sem numeração conhecida. Não testado |
| Overture endereços | Cita IBGE como origem; não testado |
| Nominatim ou Pelias | Exigem servidor; só se o índice estático não bastar |

**Recomendação:** manter o índice estático; acrescentar nomes de lugares do OSM; pedir a licença ao IBGE.
