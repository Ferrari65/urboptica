# Revisão dos 50 pontos mais repetidos (30/11/2026)

Base: SSP-SP 2024 a set/2026, município. Revisão feita por mim, a partir do logradouro, dos números prediais e de locais próximos no OpenStreetMap. **Não houve verificação em campo nem em imagem**; os nomes dos equipamentos vêm de conhecimento meu e devem ser confirmados. Lista numérica em `data/derived/v02/top50.csv` (fora do Git), na mesma ordem.

| Grupo | Posições | Quantos | Leitura |
|---|---|---|---|
| Local de grande fluxo ou evento: estações, terminais, rodoviária, estádios, autódromo, centro de exposições | 1, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 17, 18, 23, 31, 33, 34, 39, 44, 50 | 20 | Concentração plausível: muitas ocorrências distintas no mesmo endereço. A coordenada representa o equipamento, não o ponto do fato |
| Muitos números prediais (20 ou mais) num só ponto, ou praça e parque inteiros | 2, 10, 14, 15, 16, 19, 20, 21, 22, 24, 25, 28, 30, 32, 35, 36, 37, 40, 41, 42, 43, 45, 46, 47, 48, 49 | 26 | Coordenada aproximada por via ou área. Não permite localizar o quarteirão |
| Um ou dois números, sem equipamento reconhecido | 26, 27, 29, 38 | 4 | Indeterminado |

## Conclusões
- Nenhum ponto foi tratado como duplicata, removido ou redistribuído.
- Mapas por hexágono perto de estádios e terminais refletem público de passagem. A tela de segurança avisa sobre isso.
- Pontos do segundo grupo reforçam o selo de precisão baixa; calor contínuo por coordenada **não** é indicado.
- Pendente: confirmar os equipamentos em fonte oficial e perguntar à SSP como as coordenadas são atribuídas (pergunta já no pedido de acesso à informação).
