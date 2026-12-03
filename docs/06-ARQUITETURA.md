# 06 — Arquitetura Técnica

## 1. Princípios

1. **Regras separadas da engine.** Tudo em `src/systems/` é TypeScript puro (sem Phaser), testável no Vitest.
2. **Dados fora do código.** JSON em `src/data/`, validados com Zod.
3. **Cenas pequenas.** Cada cena Phaser orquestra sistemas e desenha. Nada de lógica de regra dentro de cena.
4. **Determinismo.** RNG com semente para tudo que é sorteado.
5. **Carregar só o necessário.** Assets por região, atlas de texturas, áudio comprimido.

## 2. Estrutura de pastas

```
valdria/
├─ CLAUDE.md
├─ docs/
├─ index.html
├─ package.json
├─ tsconfig.json
├─ vite.config.ts
├─ public/
│  └─ assets/
│     ├─ sprites/        # atlas (png + json) de personagens e inimigos
│     ├─ tilesets/       # tilesets 16x16
│     ├─ maps/           # mapas Tiled exportados (.json)
│     ├─ portraits/      # retratos para diálogo e ficha
│     ├─ ui/             # ícones, molduras, setas
│     ├─ audio/
│     │  ├─ music/       # .ogg + .m4a (fallback Safari)
│     │  └─ sfx/
│     └─ fonts/          # fonte pixel com acentos (PT-BR)
├─ src/
│  ├─ main.ts            # cria o Phaser.Game
│  ├─ config.ts          # resolução, escala, física, lista de cenas
│  ├─ core/
│  │  ├─ EventBus.ts     # eventos globais tipados
│  │  ├─ GameState.ts    # estado do jogo (party, inventário, flags, tempo…)
│  │  ├─ Rng.ts          # RNG com semente (sfc32/mulberry32) + helpers
│  │  ├─ SaveManager.ts  # IndexedDB, slots, autosave, versões, migrações, export/import
│  │  ├─ Clock.ts        # relógio do jogo (dia/noite)
│  │  ├─ Input.ts        # teclado, controle e toque unificados em ações
│  │  ├─ DataRegistry.ts # carrega e valida JSON, expõe getters tipados
│  │  └─ i18n.ts
│  ├─ data/
│  │  ├─ classes.json
│  │  ├─ progression.json   # curva de XP, NL, constantes de fórmulas
│  │  ├─ arts.json
│  │  ├─ ecos.json
│  │  ├─ enemies.json
│  │  ├─ items.json
│  │  ├─ affixes.json
│  │  ├─ status.json
│  │  ├─ companions.json
│  │  ├─ regions.json
│  │  ├─ quests.json
│  │  ├─ shops.json
│  │  ├─ dialogues/         # um arquivo por região/cena
│  │  ├─ chronicles/        # arcos do pós-história
│  │  ├─ dungeon-themes.json
│  │  └─ i18n/pt-BR.json
│  ├─ schemas/              # Zod: um schema por arquivo de dados
│  ├─ systems/              # SEM Phaser
│  │  ├─ stats/             # cálculo de derivados, aplicar pontos, equipamento
│  │  ├─ leveling/          # XP, LV, NL, crescimento por classe
│  │  ├─ battle/            # máquina de estados do combate, ordem, dano, status, IA
│  │  ├─ arts/              # parser de sequências de setas → golpes/Artes
│  │  ├─ ecos/              # uso, nível de Eco, efeitos
│  │  ├─ inventory/         # itens, equipamentos, loot, afixos
│  │  ├─ quests/            # progresso de missões
│  │  ├─ dialogue/          # executor de diálogos (nós, escolhas, condições, flags)
│  │  ├─ encounters/        # spawn de inimigos no mapa
│  │  ├─ dungeon/           # gerador procedural de Fendas e Torre
│  │  ├─ scaling/           # nível de inimigos por região/tier/Selos
│  │  ├─ calendar/          # semente semanal dos Castelos Errantes
│  │  └─ secrets/           # condições de easter eggs (ver 09-SEGREDOS)
│  ├─ scenes/
│  │  ├─ BootScene.ts            # carrega o mínimo e valida dados
│  │  ├─ PreloadScene.ts         # barra de carregamento
│  │  ├─ TitleScene.ts           # novo jogo / continuar / opções
│  │  ├─ CharacterCreateScene.ts # nome, aparência básica, classe
│  │  ├─ WorldScene.ts           # mapa de região (vilas e campo)
│  │  ├─ DungeonScene.ts         # dungeons fixas e procedurais
│  │  ├─ BattleScene.ts          # combate lateral
│  │  ├─ HudScene.ts             # HUD por cima do mundo (roda em paralelo)
│  │  └─ CutsceneScene.ts        # cenas roteirizadas simples
│  ├─ entities/                  # Player, Npc, MapEnemy, Chest, Door, Campfire
│  ├─ ui/                        # overlays HTML/CSS
│  │  ├─ dom.ts                  # helpers para montar/desmontar overlays
│  │  ├─ DialogueBox.ts
│  │  ├─ MainMenu.ts
│  │  ├─ CharacterSheet.ts       # a ficha com distribuição de pontos
│  │  ├─ Inventory.ts
│  │  ├─ EcoAmulet.ts
│  │  ├─ QuestLog.ts
│  │  ├─ Shop.ts
│  │  ├─ ArtsInputBar.ts         # barra de setas no combate
│  │  ├─ TouchControls.ts        # d-pad e botões virtuais
│  │  └─ styles.css
│  └─ utils/
├─ tests/                        # Vitest, espelhando src/systems
└─ tools/
   ├─ validate-data.ts           # npm run validate
   └─ make-placeholders.ts       # gera sprites temporários
```

## 3. Resolução e escala

- Resolução interna: **480 × 270** (16:9), pixel art.
- Escala inteira (`Phaser.Scale.FIT` + `pixelArt: true`, `roundPixels: true`) para ficar nítido em qualquer tela.
- Tiles 16×16. Personagens no mapa 16×24 (ou 16×32). Sprites de batalha 48×48 a 64×64; chefes até 128×128.
- Overlays HTML usam CSS com `image-rendering: pixelated` nos ícones e fonte pixel com acentos.

## 4. Fluxo de cenas

```
Boot → Preload → Title ─┬─ Novo jogo → CharacterCreate → World (Vila Maré, prólogo)
                        └─ Continuar → World (do save)

World ⇄ Dungeon          (portas/escadas)
World/Dungeon → Battle → (vitória) volta à cena anterior na mesma posição
                       → (derrota) volta à última fogueira
HudScene roda em paralelo a World/Dungeon
Overlays HTML abrem por cima de qualquer cena (o jogo pausa a cena de baixo)
```

## 5. Estado do jogo (resumo do tipo)

```ts
interface GameStateData {
  version: number;                 // versão do schema do save
  createdAt: string; playTimeSec: number;
  seedRoot: number;                // semente mestre do save
  clock: { day: number; minute: number };
  location: { regionId: string; x: number; y: number; facing: Dir };
  party: { active: string[]; reserve: string[] };   // ids de personagens
  characters: Record<string, CharacterData>;
  inventory: { items: ItemStack[]; equipment: EquipmentInstance[]; conchas: number; fragmentos: number };
  ecos: EcoInstance[];
  quests: Record<string, QuestProgress>;
  flags: Record<string, boolean | number | string>;  // história e segredos
  regionsRestored: string[];
  fendas: FendaState[];
  tower: { bestFloor: number; currentFloor: number };
  castles: Record<string, { defeated: boolean }>;   // chave = "2027-W05"
  stats: { battlesWon: number; artsDiscovered: string[]; /* … */ };
}

interface CharacterData {
  id: string; name: string; classId: string;
  level: number; xp: number; bondLevel: number;     // NL
  baseStats: Stats;        // inclui crescimento acumulado (float)
  allocated: Stats;        // pontos livres gastos
  freePoints: number;
  hp: number; pe: number;
  equipment: Partial<Record<Slot, string>>;          // ids de EquipmentInstance
  ecoSlots: (string | null)[];
  arts: string[];          // ids de Artes descobertas
}
```

## 6. Desbloqueios entre saves ("meta")

- Guardados à parte em IndexedDB (`meta` store): classes desbloqueadas (Faroleiro), conquistas, recorde da Torre.
- Assim a classe secreta, depois de desbloqueada, aparece para **novos personagens** em qualquer save.

## 7. Save

- 3 slots manuais + 1 autosave (ao entrar em região, após combate, ao descansar).
- `SaveManager` grava JSON com `version`; ao carregar save antigo, aplica migrações em sequência (`migrations[v] (data) => data`).
- **Exportar/Importar save** como arquivo `.json` (backup, trocar de navegador/celular).
- Aviso discreto na tela de título: "Seu progresso fica salvo neste navegador."

## 8. Entrada (Input)

Ações abstratas: `up, down, left, right, confirm, cancel, menu, run`.

| Ação | Teclado | Controle | Toque |
|---|---|---|---|
| Mover / setas das Artes | Setas ou WASD | D-pad / analógico | D-pad virtual |
| Confirmar | Z, Enter, Espaço | A | Botão A |
| Cancelar / apagar seta | X, Backspace, Esc | B | Botão B |
| Menu | C, Tab | Start | Botão ☰ |
| Correr | Shift | X | segurar D-pad |

Controles de toque aparecem só em dispositivos de toque e são semitransparentes.

## 9. Desempenho

- Orçamento: download inicial **< 5 MB** (código + título + Vila Maré). Demais regiões em lotes.
- Atlas de textura por região; música em streaming curto (ogg/m4a ~96 kbps).
- Object pooling para números de dano, partículas e projéteis.
- Pausar cenas que não estão visíveis. Nada de `update()` pesado em NPCs fora da tela.
- Dessaturação do Desbotar via filtro/efeito de cor da câmera do Phaser 4 (um único passe por cena, não por sprite).
- Testar no Chrome DevTools com CPU 4× mais lenta: deve ficar ≥ 50 fps.

## 10. Deploy

- `npm run build` gera `/dist` estático.
- Hospedar em Vercel/Netlify/Cloudflare Pages/GitHub Pages (qualquer um serve).
- Cache: assets com hash no nome; `index.html` sem cache.
- Opcional (marco de polimento): PWA com manifest e service worker para abrir offline e "adicionar à tela inicial" — continua sendo navegador, não é APK.

## 11. Futuro opcional: online

Fora do escopo inicial. Se for feito (Marco 12):
- Conta e **save na nuvem** (ex.: Supabase: auth + tabela `saves` com JSON).
- Placar da Torre e do Castelo da semana.
- Nada de multiplayer em tempo real.
A arquitetura já está pronta para isso porque o save é um único JSON versionado.
