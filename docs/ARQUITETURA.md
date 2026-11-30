# Arquitetura atual e critérios de migração

## Hoje (protótipo)
Scripts Python geram arquivos; o navegador faz busca, caminhada e nota. Sem servidor de aplicação.

| Dado | Formato | Tamanho |
|---|---|---|
| Endereços | JSON em blocos | 133 MB; a lista de ruas (4,3 MB) é baixada inteira |
| Ruas para caminhada | JSON em 3.186 blocos | 55 MB; até 25 blocos por lugar aberto |
| Tempos entre áreas | binário 2.047 × 2.047 | 4,2 MB, baixado inteiro |
| Serviços, ocorrências, linhas | GeoJSON | cerca de 2,5 MB |

Tamanhos sem compressão. Desempenho em celular e rede lenta **não medido**.

## Limites
- A matriz cresce com o quadrado do número de áreas: o dobro de resolução ou de cidade multiplica o arquivo.
- Atualizar um dado exige regenerar e republicar arquivos.
- Não há consulta arbitrária (filtros combinados sobre milhões de registros).
- Sem dados de usuário no servidor (favoritos, alertas, compartilhamento persistente).
- Dado com licença que proíbe redistribuição não pode ser enviado ao navegador.

## Quando migrar para PostgreSQL com PostGIS
Basta **um** destes:

| Gatilho | Limite proposto |
|---|---|
| Atualização | alguma fonte exigindo atualização mais frequente que diária |
| Volume baixado | mais de 10 MB comprimidos para a primeira resposta útil |
| Consulta dinâmica | filtros que não dá para pré-calcular (ex.: anúncios, período e categoria livres em um polígono desenhado) |
| Dados por usuário | contas, alertas ou favoritos entre dispositivos |
| Licença | fonte que só permita exibir resultados, não distribuir os dados |
| Expansão | mais de 3 cidades com publicação independente se tornar manual e frágil |
| Geomarketing ou linguagem natural | consultas ad hoc sobre várias camadas |

Os limites são propostas, não medições.

## Preparação sem complexidade antecipada
- Cada camada tem um script de geração próprio e metadados: vira um adaptador de ingestão.
- O front lê por funções (`loadBase`, `criarBusca`, `entorno`): trocar arquivo por API muda só essas funções.
- Identificadores estáveis: H3 para áreas; código do IBGE para município.
