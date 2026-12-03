# 03 — Classes, Atributos, LV e Ficha

> Todos os números aqui são o **balanceamento inicial**. A fonte de verdade no código é `src/data/classes.json` e `src/data/progression.json`. Se mudar aqui, mude lá.

## 1. Atributos primários (a "ficha")

| Sigla | Nome | O que faz |
|---|---|---|
| **FOR** | Força | Dano físico das Artes e ataques |
| **RES** | Resistência | Defesa física e PV máximo |
| **DES** | Destreza | Precisão, chance de crítico e **comandos por turno** |
| **VEL** | Velocidade | Ordem dos turnos e esquiva |
| **FOC** | Foco | Poder dos Ecos (magia) e PE máximo |
| **ESP** | Espírito | Defesa contra Ecos, resistência a status, ganho de Ímpeto |

## 2. Atributos derivados

```
PV_max      = 40 + RES*8 + LV * class.hpPerLevel
PE_max      = 10 + FOC*3 + LV
ATQ         = FOR*2 + arma.atq
DEF         = RES*1.5 + armadura.def
ATQ_ECO     = FOC*2 + acessorio.foc
DEF_ECO     = ESP*1.5 + acessorio.esp
CRIT_%      = 3 + DES*0.15 + class.critBonus        (máx. 40%)
ESQUIVA_%   = 2 + VEL*0.10                           (máx. 25%)
PRECISAO_%  = 90 + DES*0.10                          (máx. 100%)
COMANDOS    = min(9, 3 + floor((LV-1)/10) + floor(DES/25) + class.commandBonus)
GANHO_IMP   = 1 + ESP/100   (multiplicador de Ímpeto ganho)
```

- **PV** = pontos de vida. **PE** = pontos de eco (gasta para usar Ecos).
- **Comandos** = quantas setas o jogador pode digitar por turno no sistema de Artes (ver `04-COMBATE.md`).
- **Ímpeto** = barra de 0 a 100 que enche ao causar/receber dano; cheia libera a Arte Suprema.

## 3. Subir de nível (LV)

### Curva de XP
```
xpParaProximo(LV) = floor(50 * LV^1.6 + 100 * LV)
```

| LV | XP para o próximo | XP total acumulado até aqui |
|---|---|---|
| 1 | 150 | 0 |
| 2 | 351 | 150 |
| 5 | 1.156 | 1.949 |
| 10 | 2.990 | 11.181 |
| 20 | 8.034 | 62.429 |
| 30 | 14.544 | 170.967 |
| 50 | 31.140 | 612.188 |
| 75 | 57.511 | 1.695.180 |
| 99 | 87.880 | 3.415.427 |

XP de inimigo: `xpInimigo = floor(12 * LVinimigo^1.45 * tipo.mult)` (comum 1, elite 3, chefe 15). Resultado: ~8–10 lutas do mesmo nível por LV, ritmo constante.

Diferença de nível: se o inimigo está 5+ níveis abaixo da party, XP cai 15% por nível extra (mín. 10%). Evita farm sem graça e incentiva ir para conteúdo novo.

### O que acontece a cada LV
1. **Crescimento automático da classe** (tabela abaixo). Valores fracionados se acumulam; a ficha mostra o valor inteiro (`Math.floor`).
2. **+3 pontos livres** para o jogador distribuir na ficha.
3. PV e PE restaurados totalmente.
4. A cada 10 LV: +1 comando por turno; a cada 5 LV: nova Arte pode ser aprendida (ver artes da classe).

### Depois do LV 99: Níveis de Laço (sem teto)
- O LV para em 99, mas o XP continua contando para **Níveis de Laço (NL)**.
- XP por NL: `100000 * 1.02^NL`.
- Cada NL dá **+1 ponto livre** e +0,5% em todos os atributos (multiplicativo, máx. +50%).
- Exibido na ficha como `LV 99 ✦ NL 37`.
- É isso que deixa o jogo "sem fim" sem quebrar o balanceamento.

### Ficha (tela de personagem)
- Mostra: retrato, nome, classe, LV/NL, barra de XP, PV/PE, 6 atributos primários, derivados, equipamento, Ecos equipados, Artes aprendidas.
- Botões `+` ao lado de cada atributo enquanto houver pontos livres; botão **Confirmar** (só grava ao confirmar) e **Desfazer**.
- Item **Pena do Recomeço** (raro, vendido no acampamento) reseta os pontos livres para redistribuir.
- Preview em tempo real: ao passar o mouse/tocar em `+`, mostra como mudam os derivados.

## 4. As 3 classes iniciais

Todas somam **32 pontos base** e **4,2 de crescimento por LV**. Nenhuma é melhor — são estilos diferentes.

### 4.1 Brigador(a) — "quem segura a linha"
*Gente que trabalhou com o corpo: estivador, pescador, pedreiro. Bate forte, aguenta muito.*

| FOR | RES | DES | VEL | FOC | ESP |
|---|---|---|---|---|---|
| 8 | 8 | 4 | 4 | 3 | 5 |
| +1,2 | +1,2 | +0,5 | +0,4 | +0,3 | +0,6 |

- PV por LV: **12** · Bônus de comandos: 0 · Crítico extra: 0%
- **Passiva — Firmeza:** abaixo de 30% de PV, +20% de FOR e +20% de DEF.
- **Ação de classe — Proteger:** escolhe um aliado; até o próximo turno, recebe 60% do dano que iria para ele.
- **Estilo nas Artes:** setas ↑ (golpe alto) causam "Quebra-Guarda" (reduz DEF do alvo em 15% por 2 turnos).
- Arma: punhos/manoplas e martelos de trabalho.

### 4.2 Corredor(a) — "quem nunca para"
*Carteiros, entregadores, ambulantes. Rápidos, precisos, combos longos.*

| FOR | RES | DES | VEL | FOC | ESP |
|---|---|---|---|---|---|
| 6 | 4 | 8 | 8 | 3 | 3 |
| +0,8 | +0,5 | +1,1 | +1,2 | +0,3 | +0,3 |

- PV por LV: **8** · Bônus de comandos: **+1** · Crítico extra: **+7%**
- **Passiva — Embalo:** cada seta seguida que **não repete** a anterior dá +5% de dano no combo (acumula até +40%).
- **Ação de classe — Disparada:** age primeiro no próximo turno, garantido.
- **Estilo nas Artes:** setas ↓ (chutes) têm 50% de chance de atrasar o turno do alvo.
- Arma: botas, caneleiras e facas leves.

### 4.3 Tecelão / Tecelã — "quem cuida"
*Parteiras, rezadeiras, enfermeiros, professores. Ecos fortes, cura, proteção.*

| FOR | RES | DES | VEL | FOC | ESP |
|---|---|---|---|---|---|
| 3 | 4 | 5 | 5 | 9 | 6 |
| +0,3 | +0,5 | +0,6 | +0,6 | +1,3 | +0,9 |

- PV por LV: **7** · Bônus de comandos: **-1** · Crítico extra: 0%
- **Passiva — Mãos Boas:** Ecos custam 15% menos PE; curas são 20% mais fortes.
- **Ação de classe — Tecer Laço:** liga dois aliados por 3 turnos; dano recebido é dividido entre eles e curas em um também curam 50% no outro.
- **Estilo nas Artes:** Artes de Tecelão misturam setas com Eco (o último golpe dispara o Eco equipado sem gastar PE extra).
- Arma: bastões, fios/linhas e sinos.

## 5. Classe secreta — Faroleiro / Faroleira ("Guardião da Luz")

> **Spoiler.** Desbloqueio descrito em `09-SEGREDOS.md`. No jogo, a classe **não aparece** na tela de criação (nem como silhueta "???") até ser desbloqueada.

*Quem passou a vida mantendo uma luz acesa para alguém voltar.* Equilibrado e um pouco mais forte que as outras — recompensa por quem explorou o mundo com atenção.

| FOR | RES | DES | VEL | FOC | ESP |
|---|---|---|---|---|---|
| 6 | 7 | 6 | 5 | 6 | 6 |
| +0,8 | +0,8 | +0,7 | +0,7 | +0,8 | +0,8 |

- **36 pontos base** (+12,5%) e **4,6 de crescimento** (~+10%).
- PV por LV: **10** · Bônus de comandos: 0 · Crítico extra: +3%
- **Passiva — Luz Guardada:** cada vez que um aliado leva dano, ganha 1 carga de Luz (máx. 5).
- **Ação de classe — Acender:** gasta cargas:
  - 1 carga: remove status negativo de um aliado.
  - 2 cargas: revela fraquezas e resistências do inimigo pelo resto da luta.
  - 5 cargas: **Feixe do Farol** — dano de luz em todos os inimigos e cura 15% de PV da party.
- **Estilo nas Artes:** combos terminados em ↑↑ ganham 1 carga de Luz.
- Arma: lanternas, ganchos e correntes de âncora.
- **Contrapeso:** só 2 espaços de Eco (as outras classes têm 3), para continuar "um pouco" mais forte e não quebrado.

## 6. Personagens não-jogáveis da party

Os amigos (Jó, Tito, Dalva e os recrutados depois) usam as **mesmas classes e fórmulas**. Diferenças:
- Têm atributos base com pequena variação pessoal (±2 por atributo, total igual).
- Distribuição automática dos pontos livres (perfil definido no JSON), com opção "Manual" nas configurações.
- Entram no grupo com LV = média da party - 1 (nunca ficam inúteis).
- Membros fora da party ativa recebem **75% do XP** (ninguém fica para trás — literalmente o tema do jogo).

## 7. Equipamento (resumo)

Espaços: **Arma**, **Roupa**, **Acessório 1**, **Acessório 2**, **Amuleto de Eco** (com 3 espaços de Eco; 2 no Faroleiro).
Raridades: Comum (branco) → Incomum (verde) → Raro (azul) → Épico (roxo) → **Memorável** (dourado, com efeito único e uma frase de lembrança).
