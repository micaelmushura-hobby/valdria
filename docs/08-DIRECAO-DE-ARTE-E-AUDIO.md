# 08 — Direção de Arte e Áudio

## 1. Sensação geral

**"Um JRPG de PS1 lembrado com carinho, desenhado em pixel art."**
As imagens de referência (o protagonista de Legaia no original de 1998 e no remake, e a personagem de roupa de tecido rústico) servem para o **clima**, não para copiar:

- Proporções levemente "chibi" no mapa, mais alongadas nos retratos.
- Roupas de trabalho e tecido simples: coletes, calças largas, faixas, sandálias, lenços — gente comum, não armadura brilhante.
- Paleta quente e saturada nas áreas com cor (azul do mar, laranja de fim de tarde, verde de mata), contrastando com o cinza do Desbotar.
- Retratos de diálogo em estilo **anime anos 90** (olhos grandes, contorno marcado, sombra simples).

**Proibido:** recriar o visual dos personagens de Legaia (ex.: cabelo azul espetado + colete vermelho + calça roxa como no protagonista de lá). O nosso protagonista e amigos precisam ter silhueta e cores próprias.

## 2. Identidade dos personagens (guia para o artista/IA de imagem)

| Personagem | Silhueta e cores |
|---|---|
| Protagonista (Cauã/Luana) | Pele morena, cabelo preto curto e bagunçado pelo vento; camisa de algodão cru aberta, bermuda/calça arregaçada, lenço vermelho da mãe amarrado no pulso, pés descalços ou chinelo. Cores: branco cru, azul-marinho, vermelho do lenço |
| Jó (Brigadora) | Alta e forte, trança grossa, faixa no ombro machucado, macacão de estiva cortado, luvas de couro. Cores: ocre, marrom, branco do sal |
| Tito (Corredor) | Magro, boné, bolsa de carteiro atravessada, lenço no pescoço, tênis gasto. Cores: amarelo-correio, verde-oliva |
| Dalva (Tecelã) | Cabelos grisalhos presos, xale de crochê, saia longa, colar de sementes, bastão com fitas. Cores: lilás desbotado, verde-mata, branco |
| Seu Amaro / Faroleiro | Velho magro, capa de chuva amarela gasta, lanterna, barba branca. Cores: amarelo, azul petróleo |
| Desbotados | Mesma forma do ser original, mas cinza, contornos "esfarelando", olhos vazios brancos |

## 3. Especificações técnicas

| Item | Tamanho |
|---|---|
| Resolução interna | 480 × 270 |
| Tiles | 16 × 16 |
| Personagens no mapa | 16 × 24 (4 direções × 4 quadros de andar) |
| Sprites de batalha | 64 × 64 (idle 4f, ataque ←/→/↑/↓ 3f cada, dano 2f, vitória 4f, KO 1f) |
| Chefes | até 128 × 128 |
| Retratos | 64 × 64 (neutro, feliz, triste, bravo, surpreso) |
| Ícones | 16 × 16 |
| Fonte | Pixel com acentos completos do português (ex.: fontes livres tipo "Pixel Operator" ou similar com licença OFL — verificar licença) |

Paleta: limitar a ~48 cores globais para manter unidade (arquivo `public/assets/palette.hex`).

## 4. Placeholders (enquanto não houver arte)

- `tools/make-placeholders.ts` gera texturas no boot:
  - Personagens: retângulo com a cor da classe + inicial (B, C, T, F).
  - Inimigos: círculo cinza com olhos brancos.
  - Tiles: cores lisas por tipo (grama, areia, água, parede, chão).
- O jogo deve ser **totalmente jogável** só com placeholders.

## 5. Fontes de assets (sempre conferir a licença)

- **Kenney.nl** — CC0, ótimos tilesets e UI para começar.
- **OpenGameArt.org** — vários (LPC é CC-BY-SA/GPL: exige crédito e compartilhamento igual).
- **itch.io** — packs pagos e gratuitos de pixel art JRPG; ler a licença de cada um.
- Geração por IA de imagens (retratos/arte conceitual) é possível, mas os sprites animados normalmente precisam de ajuste à mão.
- Registrar todo asset de terceiros em `CREDITS.md` (nome, autor, licença, link).

## 6. Efeitos visuais

- **Desbotar:** dessaturação da câmera (filtro de cor) + partículas cinza caindo lentamente.
- **Cor voltando:** transição de 2 s, onda de cor partindo do ponto da vitória.
- **Golpes de Arte:** flash branco curto, tremor leve de tela (desligável), número de dano grande e "nome da Arte" no topo.
- **LV UP:** brilho dourado na ficha, som característico.

## 7. Áudio

- Música em loop curto (60–120 s), estilo PS1: sintetizadores quentes, percussão leve, toques regionais brasileiros (zabumba, viola, rabeca, berimbau em momentos específicos).
- Temas: Vila Maré (calmo, violão), Estrada (andamento), Ferrocinza (industrial, metálico), Batalha normal, Batalha de chefe, Fenda (abafado, com eco), Acampamento (fogueira, acolhedor), tema da avó (caixinha de música).
- SFX: passos por terreno, golpe por seta (4 sons distintos para ← → ↑ ↓ — ajuda o jogador a "sentir" o combo), crítico, Eco por elemento, menu.
- Formatos: `.ogg` + `.m4a` (Safari). Música ~96 kbps, SFX mono.
- Fontes: freesound.org (ver licença), OpenGameArt, ou composição própria.
