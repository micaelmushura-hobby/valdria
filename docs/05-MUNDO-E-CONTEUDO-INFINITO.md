# 05 — Mundo e Conteúdo Infinito

## 1. Estrutura do mundo

- Visão **top-down** (de cima, levemente inclinada, estilo JRPG 16-bit) no mundo e nas vilas.
- O mundo é dividido em **regiões** (mapas Tiled). Cada região se conecta às vizinhas pelas bordas ou por portas. Carregamento sob demanda (só a região atual + vizinhas em cache).
- Mapa-múndi acessível pelo menu, revelado conforme o jogador explora.
- **Relógio do jogo:** 1 dia de jogo = 24 min reais. Dia/noite com tinta de cor sobre a cena. Alguns NPCs, eventos e segredos só existem à noite.
- **Pontos de descanso:** fogueiras e camas (salvam, curam, avançam o tempo).
- **Viagem rápida:** entre fogueiras já visitadas (liberada no fim do Ato 1).

## 2. Regiões da história

| Região | Tipo | LV sugerido | Destaques |
|---|---|---|---|
| Vila Maré | Vila (hub inicial) | 1 | Casa da avó, cais, farol, mercadinho, igrejinha |
| Estrada das Salinas | Campo aberto | 2–5 | Posto de correio de Tito, primeiros Desbotados |
| Salinas de Cal | Vila + área | 5–9 | Porto de sal, vila operária; dungeon **Galpão de Sal Abandonado** |
| Bosque Calado | Floresta | 9–14 | Vila do bosque, casa de Dalva; dungeon **Raízes Velhas** |
| Ferrocinza | Cidade grande | 15–22 | Bairros, posto central, mercado, Dormitórios do Fundo; dungeon **Arquivo do Consórcio** |
| Castelo da Fornalha | Dungeon final | 22–26 | 3 andares, chefe final da história |

Ao libertar uma região (vencer o chefe local), ela **recupera a cor** (dessaturação removida com transição) e NPCs mudam de falas.

## 3. Regiões do pós-história (liberadas após o Ato 3)

| Região | LV base | Tema |
|---|---|---|
| Serra dos Ventos | 25+ | Montanhas, pastores, vento forte (empurra o jogador) |
| Pântano Murmurante | 30+ | Vozes de lembranças perdidas, nevoeiro leve |
| Ilhas de Coral | 35+ | Barco, ilhas pequenas, pesca rara |
| Planície Seca | 40+ | Seca, retirantes, trem abandonado |
| Acampamento dos Laços | hub | Mestre Ivo, mural de missões, recrutamento, ferreiro, loja de Ecos |

## 4. Conteúdo infinito

O jogo é "sem fim" graças a 4 sistemas que geram conteúdo novo a partir de **sementes** (RNG determinístico).

### 4.1 Fendas (dungeons procedurais)

- Aparecem no mapa como rasgos cinza nas regiões já libertadas. Sempre existem 3–5 Fendas abertas; ao concluir uma, outra surge.
- Cada Fenda tem: **semente**, **tier** (1, 2, 3…), **bioma** (da região onde está), **tema de memória**, **modificadores**.
- **Gerador** (`src/systems/dungeon/`):
  1. Algoritmo de salas e corredores (BSP) sobre grade de tiles do bioma.
  2. 3 a 8 andares (cresce com o tier). Último andar = sala do chefe.
  3. Coloca inimigos, baús, armadilhas simples, uma "sala de memória" (evento narrativo curto) e escada.
  4. Mesma semente ⇒ mesma dungeon (teste obrigatório no Vitest).
- **Tema de memória** (texto procedural com modelos): *"Aqui um vilarejo esqueceu a própria festa"*, *"Aqui uma mãe esqueceu a cantiga"*. Ao vencer o chefe, aparece a frase de resolução ("A festa voltou. Alguém trouxe o tambor.").
- **Nível dos inimigos:** `LV_fenda = LV_base_região + (tier - 1) * 4`. Tier sobe ao concluir Fendas do tier atual.

### 4.2 Selos (modificadores de dificuldade)

Cada Fenda/Castelo pode ter 0–3 Selos. Cada Selo aumenta a recompensa (+15% XP e chance de raridade).
Exemplos: *Inimigos +30% PV*, *Sem cura de itens*, *Comandos -1*, *Inimigos fracos a Luz viram imunes*, *Chefe tem 2ª fase extra*, *Ímpeto enche 50% mais devagar*.

### 4.3 Castelos Errantes (chefes semanais)

- Um castelo aparece em uma região diferente toda semana real.
- **Semente = ano + número da semana ISO** — funciona offline e todo jogador vê o mesmo castelo naquela semana.
- Estrutura feita à mão (5–6 templates de castelo em Tiled), com chefe, Selos e recompensas sorteados pela semente.
- O chefe escala para a média de LV da party (+3), com mínimo de LV 25.
- Recompensa garantida: 1 item **Memorável** por semana (na primeira vitória).
- Chefes de castelo têm histórias próprias (JSON): *O Patrão que Não Dorme*, *A Noiva que Esqueceu o Noivo*, *O Rei de Papelão*, *O Trem Sem Estação*.

### 4.4 Torre do Esquecimento (andares infinitos)

- Fica no Acampamento dos Laços.
- Cada andar é uma sala com uma luta (gerada pela semente = número do andar, sempre a mesma para todos).
- A cada 5 andares: elite. A cada 10: chefe e ponto de retorno.
- `LV_andar = 20 + andar * 1.2` (sem limite).
- Recorde salvo e exibido na ficha.

### 4.5 Crônicas (história que continua)

- Arcos narrativos novos em `src/data/chronicles/*.json` (diálogos, missões, mapas extras).
- O jogo detecta Crônicas novas no build e mostra "Nova Crônica disponível" no acampamento.
- Permite lançar atualizações de história sem mexer no código.

## 5. Escala e recompensa

- **Loot:** cada inimigo tem tabela de drop; raridade sorteada com bônus de tier/Selos.
  - Chances base: Comum 70%, Incomum 22%, Raro 6,5%, Épico 1,4%, Memorável 0,1%.
- **Afixos** em itens Incomum+: 1–4 afixos sorteados de `src/data/affixes.json` (ex.: "+5 DES", "Golpes ↓ causam Encharcado 10%").
- **Ferreiro:** melhora itens (+1 até +10) com Conchas e Fragmentos de Cor (material que cai de Fendas).
- **Conchas** (dinheiro): ganham-se em lutas, missões e vendendo itens.

## 6. Missões

| Tipo | Exemplos |
|---|---|
| Principal | Roteiro dos atos |
| Missão de laço | Uma por amigo; libera Arte Suprema e cena especial |
| Mural do Acampamento | Geradas: "Derrote 10 Desbotados de Vento", "Escolte um mascate até as Salinas", "Encontre a aliança perdida" |
| Pessoais da vila | Escritas à mão: consertar o barco do Zeca, ajudar a avó com a horta |

Estrutura das missões em JSON: `id`, `titulo`, `descricao`, `etapas[]` (tipo: falar, derrotar, coletar, ir_até, entregar), `recompensas`, `requisitos`.

## 7. Recrutamento de amigos no pós-história

- O Mural do Acampamento oferece viajantes recrutáveis (definidos à mão em `companions.json`, liberados aos poucos).
- Cada recrutável tem classe, retrato, história curta (3–4 cenas) e uma missão de laço.
- Exemplos: **Dona Zefa** (feirante, Brigadora), **Kauê** (pescador de ilha que não fala, Corredor), **Professora Lúcia** (alfabetiza adultos à noite, Tecelã), **Bené** (ex-segurança do Consórcio arrependido, Brigador).
- Party ativa: 3. Reserva ilimitada. Troca no acampamento ou em fogueiras.
