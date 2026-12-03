# CLAUDE.md — Valdria: O Desbotar

> Leia este arquivo inteiro antes de qualquer tarefa. Ele é a "lei" do projeto.
> Os detalhes de design estão em `docs/`. Em caso de conflito, **este arquivo vence**.

## 1. O que é o projeto

**Valdria: O Desbotar** (nome provisório) é um **JRPG 2D de mundo aberto, jogado no navegador**, inspirado na *sensação* de Legend of Legaia (PS1, Prokion/Contrail, 1998):

- exploração de mundo aberto com vilas, estradas, dungeons e castelos;
- **combate por turnos com sistema de Artes direcionais** (o jogador digita sequências ← → ↑ ↓ para montar combos);
- magia por **Ecos** (memórias libertadas dos inimigos);
- party de até 3 personagens, amigos que entram no grupo ao longo da jornada.

O jogo tem **começo (história principal em 3 atos + prólogo)** e depois é **"sem fim"**: dungeons procedurais, castelos rotativos, torre infinita e níveis sem teto, para o personagem continuar ficando mais forte e enfrentando chefes com os amigos.

## 2. Regras que NUNCA podem ser quebradas

1. **Navegador, não app.** O jogo roda online no navegador (desktop e celular). Nada de APK, Electron, Capacitor ou build nativo.
2. **Gráficos 2D.** Pixel art / sprites 2D. Nada de Three.js, WebGL 3D, modelos 3D. Leveza > efeitos.
3. **Desempenho é requisito, não detalhe.** 60 fps em celular intermediário. Download inicial < 5 MB. Regiões carregam sob demanda.
4. **Data-driven.** Classes, artes, ecos, inimigos, itens, diálogos, missões e regiões vivem em `src/data/*.json`. Nunca colocar números de balanceamento "chumbados" no código.
5. **Conteúdo original.** Proibido usar nomes, personagens, sprites, músicas ou textos de Legend of Legaia ou de qualquer outro jogo (nada de "Vahn", "Noa", "Gala", "Seru", "Mist", "Legaia"). Inspiração é na mecânica e no clima, não na cópia.
6. **Texto do jogo em português do Brasil.** Código, nomes de arquivos e variáveis em inglês. Comentários podem ser em português.
7. **Determinismo.** Tudo que é procedural usa o RNG com semente (`src/core/Rng.ts`). Nunca `Math.random()` em lógica de jogo.
8. **Um marco por vez.** Siga `docs/07-ROADMAP.md` em ordem. Não comece um marco sem o anterior cumprir os critérios de aceite.

## 3. Stack

| Camada | Escolha |
|---|---|
| Linguagem | TypeScript (strict) |
| Build/dev server | Vite |
| Engine 2D | **Phaser 4** (versão estável mais recente no npm; na criação deste doc era 4.2.x). Ao pesquisar exemplos, confira se a API é da v4 — muitos tutoriais na internet são da v3 |
| Mapas | Tiled (exporta JSON) |
| Menus/ficha/inventário/diálogo | Overlay HTML + CSS em cima do canvas (TypeScript puro, sem framework) |
| Validação de dados | Zod (valida todos os JSON no boot em modo dev) |
| Save | IndexedDB (via `idb-keyval`), com versão de schema e migrações + exportar/importar save em arquivo |
| Testes | Vitest (sistemas puros: fórmulas, nível, artes, gerador de dungeon) |
| Qualidade | ESLint + Prettier |
| Deploy | Site estático (Vercel, Netlify, Cloudflare Pages ou GitHub Pages) |

Detalhes completos em `docs/06-ARQUITETURA.md`.

## 4. Comandos

```bash
npm install          # instalar
npm run dev          # servidor local (Vite)
npm run build        # build de produção em /dist
npm run preview      # testar o build
npm test             # Vitest
npm run lint         # ESLint
npm run validate     # valida todos os JSON de src/data contra os schemas Zod
```

## 5. Mapa da documentação

| Arquivo | Conteúdo |
|---|---|
| `docs/01-VISAO-GERAL.md` | Pilares, loop de jogo, "começo e sem fim" |
| `docs/02-HISTORIA.md` | Mundo, história humanizada, personagens, atos |
| `docs/03-CLASSES-E-ATRIBUTOS.md` | 3 classes + 1 secreta, atributos, fórmulas, curva de LV, ficha |
| `docs/04-COMBATE.md` | Turnos, Artes direcionais, Ecos, dano, status, IA |
| `docs/05-MUNDO-E-CONTEUDO-INFINITO.md` | Regiões, Fendas procedurais, Castelos Errantes, Torre, escala |
| `docs/06-ARQUITETURA.md` | Pastas, cenas, sistemas, schemas, save, desempenho |
| `docs/07-ROADMAP.md` | Marcos de desenvolvimento com critérios de aceite |
| `docs/08-DIRECAO-DE-ARTE-E-AUDIO.md` | Estilo visual, resoluções, placeholders, fontes de assets |
| `docs/09-SEGREDOS.md` | **Spoiler.** Easter egg da classe secreta. Não expor no jogo |
| `src/data/*.json` | Dados iniciais (classes, artes) já prontos para usar |

## 6. Convenções de código

- Sistemas de regra (dano, nível, artes, loot, geração) são **funções puras** em `src/systems/`, sem importar Phaser. Assim são testáveis com Vitest.
- Cenas Phaser só orquestram: leem estado, chamam sistemas, desenham.
- Estado global em `src/core/GameState.ts`; mudanças disparam eventos no `EventBus`.
- Um arquivo = uma responsabilidade. Arquivos com mais de ~300 linhas devem ser divididos.
- Todo texto visível ao jogador passa por `src/core/i18n.ts` (chaves em `src/data/i18n/pt-BR.json`), mesmo que hoje só exista PT-BR.
- Enquanto não houver arte, use **placeholders gerados por código** (retângulos coloridos com letra/ícone). Nunca travar uma tarefa esperando arte.

## 7. Como trabalhar em cada tarefa

1. Leia o marco atual em `docs/07-ROADMAP.md` e os docs que ele referencia.
2. Proponha um plano curto (arquivos que vai criar/alterar).
3. Implemente em pequenos passos, rodando `npm test` e `npm run lint`.
4. Ao terminar, confira os **critérios de aceite** do marco e marque `[x]` no roadmap.
5. Se uma decisão de design não estiver nos docs, escolha a opção mais simples, registre em `docs/DECISOES.md` (crie se não existir) e siga.

## 8. Definição de pronto

- Roda em `npm run dev` sem erros no console.
- `npm test` e `npm run lint` passam.
- Funciona com teclado **e** toque (celular) quando houver interação.
- Nenhum número de balanceamento fora de `src/data/`.
- Mantém 60 fps na cena afetada.
