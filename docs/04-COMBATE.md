# 04 — Combate

Turnos com tela de batalha **lateral 2D** (party à direita, inimigos à esquerda, estilo JRPG clássico). O coração do combate é o **Sistema de Artes Direcionais**.

## 1. Entrando em combate

- Inimigos **visíveis no mapa** (nada de encontro aleatório invisível). Eles patrulham e perseguem ao ver o jogador.
- Encostou → transição (efeito de "rasgo" de tela, 400 ms) → `BattleScene`.
- Atacar o inimigo no mapa com o botão de ação antes do contato dá **vantagem** (party age primeiro no 1º turno). Ser pego por trás dá **desvantagem**.
- Fugir: chance = `50% + (VEL_party_média - VEL_inimigos_média) * 2%`, limitado entre 10% e 95%. Chefes: impossível.

## 2. Ordem dos turnos

- Rodadas. No começo de cada rodada, ordem por `VEL * aleatório(0,9–1,1)`.
- O jogador escolhe as ações de **todos** os membros da party, depois a rodada é executada na ordem.
- Mostrar a ordem prevista numa fileira de retratos no topo da tela.

## 3. Menu de ação

| Ação | O que faz |
|---|---|
| **Artes** | Abre a entrada de setas (ver abaixo) |
| **Ecos** | Usa um Eco equipado (gasta PE) |
| **Concentrar** | Defende (-50% dano) e ganha +25 de Ímpeto |
| **Item** | Usa um item do inventário |
| **Classe** | Proteger / Disparada / Tecer Laço / Acender |
| **Fugir** | Tenta fugir |

## 4. Sistema de Artes Direcionais

### Entrada
O jogador tem um número de **comandos** por turno (ver fórmula em `03-CLASSES-E-ATRIBUTOS.md`: 3 no LV 1, até 9). Ele digita uma sequência com as setas (teclado, controle ou botões na tela de toque):

| Seta | Golpe | Multiplicador base | Característica |
|---|---|---|---|
| ← | Braço esquerdo | 0,8 | rápido |
| → | Braço direito | 0,9 | rápido |
| ↑ | Golpe alto | 1,1 | quebra guarda (Brigador) |
| ↓ | Golpe baixo / chute | 1,0 | atrasa turno (Corredor) |

Interface: uma barra com N espaços vazios no rodapé; cada seta digitada preenche um espaço com o ícone. `Backspace`/botão "Apagar" remove a última. `Enter`/botão "Ir" confirma (não precisa preencher tudo).

### Artes (combos com nome)
- Cada classe tem uma lista de **Artes**: sequências específicas de setas (`src/data/arts.json`).
- Se a sequência digitada **contém** a sequência de uma Arte aprendida, aquele trecho vira a Arte: animação própria, multiplicador maior, efeito extra.
- Se houver várias Artes possíveis, vale a **mais longa** primeiro (parser guloso da esquerda para a direita, testado com Vitest).
- Setas que sobram viram golpes normais antes/depois da Arte.
- **Descoberta:** o jogador não vê as Artes que ainda não descobriu. Ao digitar por acaso uma sequência de Arte que ele **já tem o LV para aprender**, ela é descoberta: tela "Nova Arte!" e entra na lista. Pergaminhos vendidos/encontrados revelam sequências.
- **Artes Combinadas:** algumas Artes encadeiam outras (ex.: Arte A + Arte B na mesma sequência = bônus "Encadeado" +25%).

### Arte Suprema
- Quando o **Ímpeto** chega a 100, a classe pode usar sua Arte Suprema: sequência longa (7–8 setas) que só funciona com a barra cheia. Consome todo o Ímpeto.
- Com o Ímpeto cheio, a barra de setas **ganha espaços extras** naquele turno até caber a sequência da Suprema (ela não depende do número normal de comandos).
- A Arte Suprema de cada amigo da história é liberada na **missão de laço** dele.

### Ímpeto
- Ganha ao causar dano: `+ (dano / PV_max_alvo) * 40 * GANHO_IMP`
- Ganha ao receber dano: `+ (dano / PV_max_próprio) * 60 * GANHO_IMP`
- Concentrar: +25. Começa a luta em 0. Mantém entre lutas? **Não** (volta a 0).

## 5. Fórmulas de dano

```
// Físico (cada golpe de seta ou Arte)
base     = ATQ_atacante * mult_golpe * mult_arte
mitigado = base * (100 / (100 + DEF_alvo))
final    = mitigado * variacao(0.9..1.1) * (crítico ? 1.5 : 1) * elemento * modificadores
min 1

// Eco (magia)
base     = (eco.poder + ATQ_ECO_usuario) * nivelEco_mult
mitigado = base * (100 / (100 + DEF_ECO_alvo))
final    = mitigado * variacao(0.95..1.05) * elemento * modificadores

// Cura
cura = (eco.poder + FOC*2.5) * (Tecelão ? 1.2 : 1)
```

- Cada golpe de seta rola precisão vs. esquiva do alvo separadamente.
- **Elementos:** Maré, Brasa, Vento, Raiz, Luz, Cinza. Fraqueza 1,5×, resistência 0,5×, imune 0×. Desbotados normalmente são fracos a Luz.

## 6. Ecos (a magia)

- Ao derrotar um Desbotado, há chance (`enemy.ecoDropRate`, 3–15%) de ele libertar um **Eco**: a memória que estava presa (ex.: *Eco da Rede Remendada*, *Eco do Fogão de Lenha*, *Eco da Cantiga de Ninar*).
- Ecos são equipados no Amuleto (3 espaços; 2 no Faroleiro).
- Cada Eco: elemento, custo de PE, efeito (dano, cura, buff, debuff, invocação curta), alvo.
- **Ecos sobem de nível com o uso** (1–10). Nível 5 e 10 melhoram efeito e reduzem custo.
- Alguns Ecos dão **bônus passivo de atributo** enquanto equipados (ex.: +3 RES).
- Cada Eco tem uma **frase de memória** curta exibida ao usar pela primeira vez (ex.: *"O cheiro do café da vó às cinco da manhã."*). É assim que a história humanizada aparece até no sistema de magia.

## 7. Status

| Status | Efeito | Duração |
|---|---|---|
| Desbotando | Perde 5% PV/turno e não ganha Ímpeto | 3 turnos |
| Esquecido | Um comando a menos por turno | 2 turnos |
| Apatia | 30% de chance de não agir | 2 turnos |
| Queimado | 6% PV/turno | 3 turnos |
| Encharcado | -20% VEL, fraco a Vento | 3 turnos |
| Quebra-Guarda | -15% DEF (acumula 2×) | 2 turnos |
| Ânimo (buff) | +20% FOR e FOC | 3 turnos |
| Abrigo (buff) | -30% dano recebido | 3 turnos |

Resistência a status: `chance_final = chance_base * (100 / (100 + ESP_alvo))`.

## 8. Inimigos e IA

- Definidos em `src/data/enemies.json`: atributos por LV (crescimento), elemento, fraquezas, lista de ações com peso, comportamento.
- Perfis de IA simples por pesos e condições: `agressivo`, `defensivo`, `suporte`, `covarde` (foge com pouco PV), `chefe` (padrões por fase).
- **Chefes:** fases por % de PV, com fala entre fases; podem ter "telegrafia" (avisam o golpe forte um turno antes, para o jogador Concentrar/Proteger).
- Inimigos também usam "artes" próprias (sequências), com nomes exibidos.

## 9. Fim do combate

- Vitória: tela de resultado com XP, Conchas (dinheiro), itens, Eco (se cair). Barras de XP animando; se subir LV, tela de **LV UP** com atributos que cresceram e aviso de pontos livres.
- Ao vencer um Desbotado humano/animal, curta animação dele recuperando cor antes de sumir (ele "volta para casa").
- Derrota: volta ao último ponto de descanso (fogueira/cama) com 100% de PV e **perde 10% das Conchas**. Nada de game over punitivo.

## 10. Velocidade e conforto

- Opção de **velocidade de batalha** 1×, 2×, 3×.
- Opção **Repetir último turno** (repete as mesmas ações) — essencial no conteúdo infinito.
- Animações de golpe curtas (≤ 350 ms por seta, ≤ 1,5 s por Arte em 1×).
