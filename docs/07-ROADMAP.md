# 07 — Roadmap de Desenvolvimento

> Faça **um marco por vez**, na ordem. Cada marco termina com o jogo rodando e os critérios de aceite marcados `[x]`.
> Arte de verdade não bloqueia nada: use placeholders (`tools/make-placeholders.ts`).

---

## Marco 0 — Fundação

**Objetivo:** projeto rodando no navegador, com qualidade e deploy configurados.

- Criar projeto Vite + TypeScript (strict) + Phaser 4 (última estável).
- ESLint, Prettier, Vitest, Zod, idb-keyval.
- Scripts `dev`, `build`, `preview`, `test`, `lint`, `validate`.
- `src/config.ts` com 480×270, pixel art, escala FIT.
- `core/`: `EventBus`, `Rng` (com testes: mesma semente = mesma sequência), `DataRegistry`, `i18n`, `Input`.
- Cenas `Boot`, `Preload`, `Title` (título "Valdria: O Desbotar", opções Novo jogo / Continuar desabilitado).
- `tools/make-placeholders.ts` gera texturas simples em runtime (retângulo colorido + letra).
- Schemas Zod para `classes.json` e `arts.json` (já existentes) + `npm run validate`.

**Critérios de aceite**
- [x] `npm run dev` abre a tela de título sem erro no console.
- [x] `npm test`, `npm run lint` e `npm run validate` passam.
- [x] `npm run build` gera `/dist` e funciona com `npm run preview`.
- [x] Teclado e toque navegam no menu do título.

> Concluído em 2026-12-03. Placeholders ficaram em `src/utils/placeholders.ts` (ver `DECISOES.md`).

---

## Marco 1 — Personagem, Ficha e LV

**Objetivo:** criar personagem, ver a ficha, ganhar XP e distribuir pontos.

- `systems/stats`: derivados (fórmulas de `03-CLASSES-E-ATRIBUTOS.md`).
- `systems/leveling`: curva de XP, crescimento por classe, +3 pontos livres, Níveis de Laço.
- `progression.json` com as constantes.
- `CharacterCreateScene`: nome, escolher entre **3 classes** (Faroleiro só aparece se `meta.unlockedClasses` contiver `faroleiro`), resumo da classe e atributos.
- `ui/CharacterSheet`: ficha completa com `+`, Desfazer, Confirmar, preview de derivados.
- `SaveManager`: salvar/carregar slot, autosave, versão 1, export/import.
- Botão de debug (só em dev): "+1000 XP".

**Critérios de aceite**
- [x] Testes cobrindo: XP por nível (valores da tabela do doc), crescimento fracionado, pontos livres, NL após LV 99.
- [x] Criar personagem, salvar, recarregar a página e continuar com tudo igual.
- [x] Faroleiro **não** aparece na criação sem o desbloqueio (teste).

> Concluído em 2026-12-03. Testes em `tests/systems/` e `tests/save/`; fluxo criar → salvar → recarregar → continuar conferido no navegador. `WorldScene` é provisória até o Marco 2 (ver `DECISOES.md`).

---

## Marco 2 — Mundo explorável

**Objetivo:** andar por Vila Maré e conversar.

- `WorldScene` carregando mapa Tiled (criar Vila Maré provisória com tileset placeholder).
- `entities/Player` com movimento em grade suave, colisão, correr.
- NPCs com rotina simples (parado/andando), `systems/dialogue` com nós, escolhas, condições e flags.
- `ui/DialogueBox` (texto com efeito de digitação, retrato, pular).
- Transições entre mapas (porta/borda), `Clock` com dia/noite, fogueira/cama para salvar.
- HUD mínimo (região, hora). Controles de toque.
- Efeito de dessaturação por região (flag `restored`).

**Critérios de aceite**
- [x] Andar pela vila, entrar na casa da avó e voltar.
- [x] Diálogo com escolha que muda uma flag e outra fala reage a ela.
- [x] Dia e noite visíveis; um NPC só aparece à noite.
- [x] 60 fps no celular (ou CPU 4× lenta no DevTools ≥ 50 fps).

> Concluído em 2026-12-03. Zeca pede ajuda com a rede (flag `vila.zeca_rede`); Lurdes e a avó reagem. Joca só aparece à noite no cais. Medido no Chrome: ~60 fps andando pela vila, também com CPU 4× lenta. Mapas gerados por `npm run maps` (ver `DECISOES.md`).

---

## Marco 3 — Combate núcleo

**Objetivo:** o combate com Artes direcionais funcionando e divertido.

- `systems/arts`: parser de sequências (guloso, Arte mais longa primeiro) — **testes extensos**.
- `systems/battle`: máquina de estados (início → escolha → execução → checagem → fim), ordem por VEL, dano físico, crítico, esquiva, Ímpeto, Concentrar, fuga.
- `BattleScene`: layout lateral, `ui/ArtsInputBar`, números de dano, fileira de ordem de turno.
- Inimigos do Ato 1 em `enemies.json` com IA por pesos.
- Inimigos visíveis no mapa (`entities/MapEnemy`) com perseguição, vantagem/desvantagem.
- Tela de vitória com XP/Conchas, tela de LV UP; derrota volta à fogueira.
- Descoberta de Artes ("Nova Arte!").
- Velocidade de batalha 1×/2×/3× e "Repetir último turno".

**Critérios de aceite**
- [x] Prólogo: lutar contra o cachorro desbotado no cais, vencer, cor volta ao cachorro.
- [x] Digitar uma sequência que contém uma Arte executa a Arte (teste + manual).
- [x] Subir de nível no meio da sessão e distribuir pontos.
- [x] Combate jogável só com toque no celular.

> Concluído em 2026-12-03. Ecos, Item e ações de classe aparecem no menu, mas desabilitados (Marcos 4/5). Status já funcionam no combate (`statuses.json`); falta só a parte de Ecos/itens do Marco 4.

---

## Marco 4 — Ecos, itens e equipamento

- `ecos.json`, `systems/ecos` (PE, níveis de Eco, frase de memória), `ui/EcoAmulet`.
- Status (`status.json`) aplicados no combate.
- `items.json`, `affixes.json`, `systems/inventory` (loot, raridades, afixos), `ui/Inventory`, equipar e ver diferença na ficha.
- Lojas (`shops.json`, `ui/Shop`) em Vila Maré e Salinas.

**Critérios de aceite**
- [ ] Cair um Eco de um inimigo, equipar e usar no combate.
- [ ] Comprar e equipar arma, ver ATQ mudar na ficha.
- [ ] Testes de loot determinístico com semente.

---

## Marco 5 — Party e amigos

- `companions.json` com Jó, Tito, Dalva (dados, retratos placeholder, perfil de pontos).
- Party ativa de 3, reserva com 75% de XP, troca em fogueira.
- Ações de classe (Proteger, Disparada, Tecer Laço, Acender).
- Cenas de fogueira (conversas entre amigos liberadas por progresso).
- Missões (`quests.json`, `systems/quests`, `ui/QuestLog`), incluindo estrutura de missão de laço.

**Critérios de aceite**
- [ ] Recrutar um amigo via evento, lutar em trio.
- [ ] Cada ação de classe funciona e tem teste.

---

## Marco 6 — Vertical slice: Prólogo + Ato 1 (primeiro deploy público)

- Mapas: Vila Maré completa, Estrada das Salinas, Salinas de Cal, Bosque Calado.
- Dungeons: Galpão de Sal Abandonado, Raízes Velhas, com chefes (fases, telegrafia).
- Todos os diálogos do Prólogo e Ato 1 (ver `02-HISTORIA.md`).
- Música e SFX básicos.
- Viagem rápida entre fogueiras.
- **Deploy** em hospedagem estática.

**Critérios de aceite**
- [ ] Jogar do início até Dalva entrar no grupo (~2–3 h) sem bloqueio.
- [ ] Link público abrindo no celular e no PC.

---

## Marco 7 — Atos 2 e 3 (fim da história)

- Ferrocinza (cidade grande, vários bairros), Dormitórios do Fundo, Arquivo do Consórcio, Castelo da Fornalha.
- Luta contra Rui com comando especial "Lembrar".
- Chefe final em duas fases + Arte de Laço do grupo.
- Desfecho, créditos e transição para o pós-história (Acampamento dos Laços).
- Missões de laço de Jó, Tito e Dalva (Artes Supremas).

**Critérios de aceite**
- [ ] História jogável do começo ao fim.
- [ ] Depois dos créditos, o jogador continua no mesmo save, no acampamento.

---

## Marco 8 — Fendas procedurais

- `systems/dungeon`: gerador BSP por bioma, andares, salas de memória, chefe.
- `dungeon-themes.json` com modelos de frases de memória.
- Selos, tiers, `systems/scaling`.
- Fendas aparecendo no mapa das regiões restauradas.
- Ferreiro e Fragmentos de Cor.

**Critérios de aceite**
- [ ] Mesma semente gera a mesma Fenda (teste).
- [ ] Concluir uma Fenda faz outra surgir; tier sobe.
- [ ] Uma Fenda tier 1 leva 10–15 min.

---

## Marco 9 — Castelos Errantes e Torre do Esquecimento

- `systems/calendar`: semente da semana ISO.
- 5–6 templates de castelo; chefes semanais com história.
- Torre infinita com recorde em `meta`.
- Regiões do pós-história (Serra dos Ventos, Pântano Murmurante, Ilhas de Coral, Planície Seca).
- Recrutáveis do Mural.

**Critérios de aceite**
- [ ] Mudar a data do sistema muda o castelo; mesma semana = mesmo castelo.
- [ ] Torre chega ao andar 50 sem erro (teste automatizado de geração).

---

## Marco 10 — Segredos e classe secreta

- Implementar a cadeia de `09-SEGREDOS.md` com `systems/secrets`.
- Desbloqueio de Faroleiro em `meta`, aparece na criação de personagem.
- Seu Amaro como companheiro opcional.

**Critérios de aceite**
- [ ] Cadeia completa testável com um save de debug.
- [ ] Nenhuma pista explícita na interface (sem "???" na criação de personagem).

---

## Marco 11 — Polimento

- Áudio completo, opções de volume, acessibilidade (tamanho de texto, modo daltônico nos elementos, reduzir tremor de tela).
- Ajuste fino de balanceamento (planilha de simulação via script `tools/simulate-battles.ts`).
- PWA (manifest + service worker) opcional.
- Testes em Chrome, Firefox, Safari (iOS) e Chrome Android.

---

## Marco 12 (opcional) — Online

- Contas e save na nuvem (Supabase ou similar).
- Placar da Torre e do Castelo da semana.
