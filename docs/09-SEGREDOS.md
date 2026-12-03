# 09 — Segredos (SPOILER)

> Este arquivo descreve easter eggs. **Nada aqui deve aparecer em tutoriais, dicas de carregamento ou menus.**
> Implementação em `src/systems/secrets/` com flags em `GameState.flags` e desbloqueio em `meta`.

## A classe secreta: Faroleiro / Faroleira

### A história por trás

**Seu Amaro**, o velho calado do farol de Vila Maré, é tratado como figurante: senta na escada do farol e não responde a ninguém. Diálogo padrão: *"…"*.

Há 40 anos, o filho dele, **Dito**, saiu para pescar numa tempestade e não voltou. Amaro manteve o farol aceso todas as noites, por 40 anos, "para o menino achar o caminho". Ele escreveu cartas para o filho que nunca mandou — não tinha para onde. Quando a Fornalha começou a puxar a Cor do mundo, o farol se apagou e Amaro desbotou em silêncio. Não virou monstro: só parou.

O jogador nunca recebe essa história de graça. Ela aparece aos poucos nas cartas.

### As 5 Cartas Não Enviadas

Itens-chave **sem descrição de uso**, apenas o texto da carta (curto, emocionante, assinado "Pai").
Cada uma está num lugar estranho, que só jogadores curiosos encontram:

| # | Onde | Condição |
|---|---|---|
| 1 | Dentro de uma garrafa no cais de Vila Maré | Interagir com a água no **último tile** do cais, só **depois de voltar** à vila após o Ato 1 |
| 2 | Banco da praça de Ferrocinza | Sentar no banco (interagir) **à noite** e esperar até o relógio do jogo virar meia-noite |
| 3 | Barriga de um peixe raro ("Peixe-lua Cinzento") | Pescar nas Ilhas de Coral; 2% de chance por fisgada, só de madrugada |
| 4 | Pé de uma árvore no Bosque Calado | Dar **3 voltas completas** em torno da árvore torta perto da casa de Dalva, sem parar |
| 5 | Torre do Esquecimento | Sala vazia no **andar 33** (sem inimigos naquela sala, só a carta no chão) |

### A pista (a única)

- Grafite pequeno em um muro de Ferrocinza e na parede interna do posto de correio: *"Carta que não chega pesa no peito de quem escreve."*
- Se **Tito** estiver na party ativa e o jogador tiver ao menos 1 carta, ao passar pelo farol Tito comenta: *"Ei… isso aqui é carta. Carta tem que chegar em algum lugar, sabia?"* (fala única).

### O desbloqueio

1. Com as 5 cartas no inventário, ir ao **farol de Vila Maré entre 00:00 e 03:00** (horário do jogo).
2. Interagir com Seu Amaro → opção nova: **"Entregar as cartas"**.
3. Se Tito estiver na party, cena extra: Tito, o carteiro, "entrega oficialmente" as cartas e lê o nome do destinatário em voz alta: *"Para Dito. Endereço: o mar."*
4. Amaro sobe ao topo do farol com o jogador. Mini-cena: as cartas viram luz e acendem o farol pela primeira vez desde o Desbotar. A cor volta ao velho.
5. Amaro fala pela primeira vez: *"Quarenta anos acendendo pra ele voltar. Hoje acendi pra vocês irem."*
6. Recompensas:
   - **Classe Faroleiro/Faroleira desbloqueada** (registrada em `meta.unlockedClasses`, vale para novos personagens em qualquer save).
   - Item Memorável **"Lanterna do Faroleiro"** (acessório: +2 em todos os atributos e começa toda luta com 2 cargas de Luz — funciona em qualquer classe).
   - **Seu Amaro entra como companheiro opcional** (classe Faroleiro, LV = média da party).
   - Conquista "A Luz Espera".
   - O farol de Vila Maré fica aceso à noite para sempre naquele save (visual).

### Regras de implementação

- A classe **não aparece** na criação de personagem antes do desbloqueio — nem como silhueta, nem "???".
- Cartas não aparecem no Diário de Missões. O inventário mostra só o texto.
- Flags: `secret.letter1..5`, `secret.amaroDelivered`, `meta.unlockedClasses: ['faroleiro']`.
- Deve haver um save de debug (`tools/debug-saves/faroleiro-ready.json`) para testar a cadeia.

## Pequenos easter eggs extras (opcionais)

- **Sequência do farol:** digitar ↑ ↑ ↓ ↓ ← → ← → como Arte com o Faroleiro executa "Sinal ao Mar" (só animação e uma fala; nenhuma vantagem).
- **Dona Celeste:** se o jogador visitar a avó 10 vezes em dias diferentes, ela passa a chamá-lo pelo nome sempre — sem buff nenhum. Só isso.
- **Cachorro do Zeca:** depois do prólogo, ele segue o jogador pela vila se for alimentado com um peixe.
