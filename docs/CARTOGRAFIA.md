# Revisão cartográfica (30/11/2026)

Avaliação minha, a partir de capturas em desktop. Não houve teste com usuários, de daltonismo ou em celular nesta rodada.

## Problemas encontrados

| Problema | Efeito | Situação |
|---|---|---|
| Duas escalas azuis sobrepostas (terreno e registros) | Impossível saber o que a cor dizia | Corrigido: uma visão por vez |
| Linhas de transporte saturadas sobre temas de dados | Competiam com o dado | Corrigido: cinza e fino nos temas |
| Contas brancas de estações em toda a cidade | Ruído | Corrigido: só aproximado |
| Escala de vários tons na segurança; classe baixa se confundia com o fundo | Ordem pouco clara | Corrigido: um só tom, validado |
| Tendência alta de inundação era a cor menos visível | Hierarquia invertida | Corrigido |
| Setores de risco como linhas vermelhas soltas | Pareciam vias | Corrigido: hachura e tracejado |
| Sem valor nem nome nas áreas | Leitura só pela legenda | Corrigido em Imóveis; falta em segurança e alagamento |
| Sem distinção visual de "sem dado" | Ausência parecia valor baixo | Hachura em Imóveis; falta nos demais |
| Escala fixa deixava um ano quase de uma cor só | Não diferenciava | Corrigido: por ano; fixa só na animação |

## Ainda ruim
- Três faixas no topo (cabeçalho, modos, frase) tiram altura do mapa.
- Controles de zoom no meio da borda inferior.
- Rótulos do mapa-base (nomes de cidades) por cima dos temas.
- Nos temas, não há contorno forte do município.
- Painel à esquerda cobre a parte oeste; falta ajustar o enquadramento.
- Celular não revisado para os temas novos.

## Animações atuais
Entrada de câmera; voo ao lugar; colunas da nota subindo; raio que se abre; trajetos que se desenham; isócrona por minuto; cor que surge ao entrar no tema; contorno que pulsa no distrito escolhido; linha do tempo dos preços; traço em movimento nas linhas (só destaque, não são trens). Todas respeitam a redução de movimento, exceto a linha do tempo, que é iniciada pela pessoa.

## Rodada de 01/12/2026

| Problema | Correção |
|---|---|
| Azuis vizinhos quase iguais (o verificador de paleta reprovou: ΔE 9,5) | Escala de amarelo a violeta, aprovada em separação normal e para daltonismo; contraste baixo do amarelo compensado com contorno e valor escrito |
| Áreas sem valor | Valor escrito em segurança, imóveis e registros de alagamento |
| Hachuras finas | Mais largas, com halo branco; setores de risco com tracejado escuro |
| "Sem dado" sem marca na segurança | Hachura cinza |
| Legendas em lista, com faixas ambíguas | Escala em degraus com o limite escrito entre as cores |
| Três tons de água parecidos | Ciano, azul e violeta escuro |

Movimento: números que contam até o valor, barras e degraus que crescem, cartões que levantam, contorno ao apontar. Tudo respeita a redução de movimento.

Em fundo escuro a escala se inverte (amarelo passa a ser o maior). Não testado com pessoas, nem em simulador de daltonismo sobre as capturas.

## Gráficos (01/12/2026)

| Pergunta | Forma | Antes |
|---|---|---|
| Como o preço mudou? | Linha, distrito contra a cidade | 21 colunas sem eixo |
| Este ano está pior que o anterior? | Duas linhas por mês | Série corrida de colunas |
| Quanto alagou por ano? | Colunas com a média dos anos completos; ano incompleto vazado | Colunas sem referência |
| Que categoria pesa? | Barras da maior para a menor | Ordem fixa |
| Dia da semana | Colunas | Barras com percentual |

Todos: eixo em zero, valor ao apontar, tocar ou usar as setas, e tabela. Contagem de distrito e de cidade não dividem o mesmo eixo.

## Direção visual (01/12/2026)

A pessoa responsável recusou a versão clara: pediu aparência mais tecnológica, outro layout de mapa e os dados em tela própria. Agora: tema escuro por padrão, Space Grotesk e IBM Plex Sans, navegação em trilho lateral, busca flutuante e tela **Dados** com indicadores, gráficos e tabelas ordenáveis. Escala do mapa no escuro: índigo, roxo, rosa, laranja e amarelo (separação normal aprovada; índigo e roxo ficam no limite para protanopia, compensados pelo valor escrito).

## Três direções visuais (01/12/2026)

Protótipos funcionando com dados reais em `experiments/P2-atlas-vivo/direcoes/` (abrir com o servidor local em `/direcoes/a.html`, `b.html`, `c.html`):

- **A, Diagrama:** linguagem de sinalização de transporte. Papel e tinta, Archivo condensada, um único sinal laranja, estações como anéis (baldeação maior), lista editorial ligada ao mapa.
- **B, Observatório:** satélite escurecido em tela cheia, sem caixas, Sora fina, série que se desenha embaixo.
- **C, Maquete:** distritos em relevo pelo preço, luz de dia, Fraunces, folha com foto real creditada.

Escolha: **A** como identidade do produto (mais legível, mais reconhecível, funciona no celular); **C** como vista especial de Imóveis; **B** descartada como padrão (texto e rótulos do mapa brigam sobre a imagem), mantida como ideia para o modo satélite.

## Diagrama aplicado (01/12/2026)

Direção A virou o tema padrão ("Diagrama"): Archivo condensada nos títulos e números, papel #f6f7f5 e tinta #0d0d0d, traço de 2–3 px no lugar de sombra, cantos retos, laranja #ff4f00 só para o que está ativo, linhas de metrô com casco de papel e estações como anéis de tinta. O tema escuro continua disponível em Aparência. Ainda fora da identidade: cubos 3D de pontos (vermelho e azul), cores da matriz de tempos e da grade horária, e a legenda do celular.

## Revisão final do Diagrama (01/12/2026)

Alfinetes numerados redondos com ponta, laranja quando apontados, cartão com traço; oito áreas em uma linha acima de 1200 px e em duas linhas de quatro entre 861 e 1199 px; eixos proporcionais nos gráficos de meia largura; passeio guiado com destaque reto. Conferido em 1440, 1100 e 390 px, sem rolagem lateral. Não conferido: leitor de tela e alto contraste sobre o Diagrama.

## Sobras do visual antigo corrigidas (01/12/2026)

Marcadores de Serviços (placas quadradas com traço), caminhada a pé (preto até 5 min, laranja até 10, laranja claro até 15; sem brilho), alcance por transporte em tinta e cinza, círculo do raio tracejado em tinta, barras e relógio dos detalhes em tinta, faixa de áreas em duas linhas com o painel aberto, alto contraste e laranja de texto (#b83c00) com contraste AA, ícone da aba. As bolinhas por tipo de lugar no raio continuam coloridas: são categorias e precisam de cores distintas.

A identidade da interface passou a valer para todos os estilos de mapa (Diagrama, Satélite, Satélite 3D, Noite, Maquete); só o mapa muda. A Maquete ganhou as cores de papel do Diagrama.
