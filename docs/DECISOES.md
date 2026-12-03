# Registro de Decisões

Anote aqui toda decisão de design ou técnica que não estava nos docs. Formato: data — decisão — motivo.

- 2026-12-03 — Engine: Phaser 4 (versão estável no npm na data: 4.2.1) — leve, 2D, roda em qualquer navegador; preferir a versão estável mais recente.
- 2026-12-03 — Single-player com save local (IndexedDB) + exportar/importar; online fica para o Marco 12 opcional — reduz custo e complexidade no lançamento.
- 2026-12-03 — Resolução interna 480×270 com pixel art e escala inteira — nítido em qualquer tela e leve.
- 2026-12-03 — Inimigos visíveis no mapa (sem encontro aleatório invisível) — mais conforto para sessões curtas.
- 2026-12-03 — Ferramentas do Marco 0: Phaser 4.2.1 (exato), Vite 8, Vitest 5, Zod 4, ESLint 10. TypeScript fixado em ~6.0 (não 7.x) porque o typescript-eslint ainda só suporta TS < 6.1 — atualizar quando o typescript-eslint suportar TS 7.
- 2026-12-03 — Placeholders gerados em runtime ficam em `src/utils/placeholders.ts` (não em `tools/make-placeholders.ts`, como diziam docs/06 e o roadmap): código em `tools/` não entra no bundle do jogo. — mantém o requisito "gera texturas no boot".
- 2026-12-03 — Textos de conteúdo (nome de classe, Arte, frase de memória) ficam nos próprios JSON de dados; `src/data/i18n/pt-BR.json` guarda só textos de interface. O i18n aceita variantes de gênero `{ "m": "...", "f": "..." }` para o protagonista Cauã/Luana. — evita duplicar cada Arte em dois arquivos.
- 2026-12-03 — Menus em overlay HTML: a camada `#ui` tem 480×270 "pixels do jogo" e é escalada por CSS `transform` para cobrir o canvas exatamente (`src/ui/dom.ts`). — o CSS dos menus usa as mesmas medidas da resolução interna.
- 2026-12-03 — Entrada de teclado usa `KeyboardEvent.code` (posição física), então WASD funciona em teclado ABNT2. Controle via Gamepad API (mapeamento "standard"). — docs/06 §8.
- 2026-12-03 — Fonte: enquanto não houver fonte pixel com licença OFL conferida, o CSS usa `'Pixel Operator'` com fallback para monoespaçada do sistema. — não travar tarefa esperando asset.
- 2026-12-03 — `npm run validate` também roda regras cruzadas: `classId` de cada Arte existe, ids únicos, nenhuma sequência repetida na classe, toda classe tem Arte de LV 1, e toda Arte não-Suprema cabe nos comandos do LV em que é aprendida (pior caso, sem bônus de DES). Todo JSON novo em `src/data` precisa de schema registrado em `src/schemas/index.ts`. — erros de dados aparecem antes de rodar o jogo.
- 2026-12-03 — Prettier ignora `*.md` e `src/data/` (escritos à mão em formato compacto e legível; os dados são conferidos pelo validate). — `npm run lint` roda ESLint + `prettier --check`.
- 2026-12-03 — `vite.config.ts` usa `base: './'` — o `/dist` funciona em qualquer hospedagem estática, inclusive em subpasta. Escolha da hospedagem fica para o Marco 6 (primeiro deploy público).
- 2026-12-03 — Lint proíbe `Math.random` em `src/` e `import 'phaser'` em `src/systems` e `src/schemas` — garante as regras 2.7 e 6 do CLAUDE.md automaticamente.
- 2026-12-03 — (Marco 1) `CharacterData.xp` guarda o XP **dentro do LV atual** (ou do NL atual após o LV 99), não o total da vida. O total acumulado é calculado por `totalXpForLevel`. — simplifica a barra de XP e o laço de subida.
- 2026-12-03 — (Marco 1) Crescimento por LV é somado com arredondamento a 6 casas (`baseStats` guarda a fração). Sem isso, 0,3 × 10 em ponto flutuante dá 2,999… e a ficha mostraria 1 ponto a menos.
- 2026-12-03 — (Marco 1) Níveis de Laço: o NL n→n+1 custa `floor(100000 × 1,02^n)` (o primeiro NL custa 100.000). O bônus de "+0,5% multiplicativo" é **linear** (1 + 0,005 × NL, teto +50%) e multiplica (base + pontos gastos) antes do `floor`. — é o que os campos `statMultPerBond`/`statMultMax` do progression.json descrevem.
- 2026-12-03 — (Marco 1) Subir de NL também restaura PV/PE, como subir de LV.
- 2026-12-03 — (Marco 1) Ao confirmar pontos, PV/PE atuais sobem junto com o novo máximo (ninguém fica "ferido" por ganhar RES). Fechar a ficha sem confirmar descarta a distribuição pendente.
- 2026-12-03 — (Marco 1) "Aparência básica" da criação (docs/06) = escolha Ele/Ela: define nome padrão (Cauã/Luana), o nome da classe (Brigador/Brigadora) e o campo `gender` no personagem (campo novo, não estava no tipo do docs/06). Visual de aparência fica para quando houver arte.
- 2026-12-03 — (Marco 1) O personagem já nasce conhecendo a(s) Arte(s) de LV 1 da própria classe (não Suprema, não escondida), para o tutorial do prólogo ter o que ensinar. As demais seguem a regra de descoberta do docs/04.
- 2026-12-03 — (Marco 1) Nome: até 12 caracteres (`newgame.json`), espaços repetidos e caracteres de controle removidos; vazio vira o nome padrão. Valores do novo jogo ficam em `src/data/newgame.json`.
- 2026-12-03 — (Marco 1) Save v1 contém só o que já existe (personagens, party, local, relógio, Conchas/Fragmentos, flags, regiões restauradas, estatísticas). Inventário, Ecos, missões, Fendas, Torre e Castelos entram nos marcos deles **via migração** (`src/core/save/migrations.ts`). O recorde da Torre fica só no `meta` (docs/06 §6), não no save — resolve a duplicidade entre §5 e §6.
- 2026-12-03 — (Marco 1) Saves e meta ficam em dois bancos IndexedDB (`valdria-saves`, `valdria-meta`): o `createStore` do idb-keyval só cria um object store por banco. Um save só é gravado depois de passar no schema; slots corrompidos aparecem como "danificado" sem quebrar a lista.
- 2026-12-03 — (Marco 1) Autosave por enquanto só ao criar o personagem (= entrar na Vila Maré). Os outros gatilhos do docs/06 (entrar em região, após combate, descansar) entram com os marcos 2 e 3.
- 2026-12-03 — (Marco 1) `WorldScene` provisória: mostra o personagem e o menu (Ficha, Salvar, Exportar, Voltar ao título, "+1000 XP" só em dev). O Marco 2 a substitui pelo mapa explorável. Título ganhou "Importar save" para quem chega com um arquivo e nenhum save no navegador.
- 2026-12-03 — (Marco 1) Overlays usam uma pilha de foco (`src/ui/focus.ts`): só o overlay do topo recebe ações do Input. Enquanto um campo de texto está focado, só Enter, Esc, ↑ e ↓ viram ação; as outras teclas (WASD, Espaço, Backspace…) ficam para a digitação.
