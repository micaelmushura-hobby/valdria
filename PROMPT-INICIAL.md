# Prompts para colar no Claude Code (VS Code)

Abra a pasta `valdria/` no VS Code, abra o Claude Code e cole um prompt por vez.

---

## 1º prompt — entender o projeto (não programa nada ainda)

```
Leia o CLAUDE.md e todos os arquivos em docs/ e src/data/.
Depois me responda, sem escrever código ainda:
1. Um resumo de 10 linhas do jogo.
2. Qualquer contradição ou lacuna que você encontrou entre os documentos.
3. Seu plano para o Marco 0 do docs/07-ROADMAP.md (lista de arquivos que vai criar).
```

## 2º prompt — executar o Marco 0

```
Execute o Marco 0 do docs/07-ROADMAP.md seguindo o CLAUDE.md.
Use a versão estável mais recente do Phaser 4.
Ao final rode npm test, npm run lint, npm run validate e npm run build,
marque os critérios de aceite no roadmap e me diga como testar no navegador.
```

## Próximos marcos (repita mudando o número)

```
Execute o Marco N do docs/07-ROADMAP.md. Antes, leia os docs que ele cita.
Mostre o plano, implemente, rode os testes e marque os critérios de aceite.
Se precisar decidir algo que não está nos docs, registre em docs/DECISOES.md.
```

## Prompts úteis no dia a dia

- **Testar balanceamento:** `Crie tools/simulate-battles.ts que simula 1000 lutas de cada classe no LV 1, 10, 30 e 60 contra os inimigos da região correspondente e mostra taxa de vitória e turnos médios.`
- **Revisar desempenho:** `Analise a cena X com foco em desempenho no celular (60 fps). Liste problemas e corrija.`
- **Escrever diálogos:** `Escreva os diálogos do Prólogo em src/data/dialogues/vila-mare.json seguindo o tom de docs/02-HISTORIA.md (fala brasileira natural, máx. 3 linhas por caixa).`
- **Nova Crônica:** `Crie uma Crônica nova em src/data/chronicles/ sobre <tema>, com 3 missões, 1 Fenda especial e 1 chefe.`
