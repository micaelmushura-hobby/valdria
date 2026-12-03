import type { z } from 'zod';
import { artsFileSchema, type ArtsFile } from './arts';
import { classesFileSchema, type ClassesFile } from './classes';
import { i18nDictSchema } from './i18n';
import { progressionFileSchema, type ProgressionFile } from './progression';
import { dialoguesFileSchema, brokenLinks, type DialogueDef, type DialoguesFile } from './dialogue';
import { newGameFileSchema, type NewGameFile } from './save';
import {
  npcsFileSchema,
  regionsFileSchema,
  worldFileSchema,
  type NpcsFile,
  type RegionsFile,
  type WorldFile,
} from './world';
import type { I18nDict } from '../core/i18n';
import { commandsPerTurn } from '../systems/stats/commands';

export * from './arts';
export * from './classes';
export * from './common';
export * from './dialogue';
export * from './world';
export * from './progression';
export { i18nDictSchema } from './i18n';
export * from './save';

/**
 * Um schema por arquivo de src/data (caminho relativo, com "/").
 * Todo JSON novo em src/data precisa ser registrado aqui, ou o validate falha.
 */
export const DATA_SCHEMAS: Readonly<Record<string, z.ZodType>> = {
  'classes.json': classesFileSchema,
  'arts.json': artsFileSchema,
  'progression.json': progressionFileSchema,
  'newgame.json': newGameFileSchema,
  'i18n/pt-BR.json': i18nDictSchema,
  'world.json': worldFileSchema,
  'regions.json': regionsFileSchema,
  'npcs.json': npcsFileSchema,
  'dialogues/vila_mare.json': dialoguesFileSchema,
};

/** Arquivos de diálogo (todos são juntados num só dicionário). */
export const DIALOGUE_FILES = Object.keys(DATA_SCHEMAS).filter((f) => f.startsWith('dialogues/'));

export interface GameData {
  classes: ClassesFile;
  arts: ArtsFile;
  progression: ProgressionFile;
  newGame: NewGameFile;
  i18n: I18nDict;
  world: WorldFile;
  regions: RegionsFile;
  npcs: NpcsFile;
  /** Todos os diálogos de todos os arquivos, por id. */
  dialogues: Record<string, DialogueDef>;
}

/** Monta o GameData a partir dos arquivos (já validados). */
export function assembleGameData(files: Readonly<Record<string, unknown>>): GameData {
  const dialogues: Record<string, DialogueDef> = {};
  for (const f of DIALOGUE_FILES) Object.assign(dialogues, (files[f] as DialoguesFile).dialogues);
  return {
    classes: files['classes.json'] as ClassesFile,
    arts: files['arts.json'] as ArtsFile,
    progression: files['progression.json'] as ProgressionFile,
    newGame: files['newgame.json'] as NewGameFile,
    i18n: files['i18n/pt-BR.json'] as I18nDict,
    world: files['world.json'] as WorldFile,
    regions: files['regions.json'] as RegionsFile,
    npcs: files['npcs.json'] as NpcsFile,
    dialogues,
  };
}

export interface DataIssue {
  file: string;
  path: string;
  message: string;
}

function formatPath(path: readonly PropertyKey[]): string {
  return path.map((p) => (typeof p === 'number' ? `[${p}]` : `.${String(p)}`)).join('');
}

/** Valida cada arquivo contra seu schema. */
export function validateFiles(files: Readonly<Record<string, unknown>>): DataIssue[] {
  const issues: DataIssue[] = [];
  for (const [file, content] of Object.entries(files)) {
    const schema = DATA_SCHEMAS[file];
    if (!schema) {
      issues.push({ file, path: '', message: 'arquivo sem schema registrado em src/schemas' });
      continue;
    }
    const result = schema.safeParse(content);
    if (!result.success) {
      for (const issue of result.error.issues) {
        issues.push({ file, path: formatPath(issue.path), message: issue.message });
      }
    }
  }
  for (const file of Object.keys(DATA_SCHEMAS)) {
    if (!(file in files)) issues.push({ file, path: '', message: 'arquivo obrigatório ausente' });
  }
  return issues;
}

function duplicates<T>(items: readonly T[]): T[] {
  const seen = new Set<T>();
  const dup = new Set<T>();
  for (const it of items) (seen.has(it) ? dup : seen).add(it);
  return [...dup];
}

/** Regras que cruzam arquivos (só rodar depois que cada arquivo passou no schema). */
export function crossCheck(data: GameData): DataIssue[] {
  const issues: DataIssue[] = [];
  const add = (file: string, path: string, message: string) => issues.push({ file, path, message });

  const classes = data.classes.classes;
  const classById = new Map(classes.map((c) => [c.id, c]));
  for (const id of duplicates(classes.map((c) => c.id))) add('classes.json', id, 'id duplicado');

  const arts = data.arts.arts;
  for (const id of duplicates(arts.map((a) => a.id))) add('arts.json', id, 'id duplicado');

  const cmd = data.progression.derived.commands;
  const maxLevel = data.progression.maxLevel;

  arts.forEach((art, i) => {
    const where = `.arts[${i}] (${art.id})`;
    const cls = classById.get(art.classId);
    if (!cls) {
      add('arts.json', where, `classId "${art.classId}" não existe em classes.json`);
      return;
    }
    // Toda Arte, inclusive easter egg, precisa ser alcançável.
    if (art.learnLevel > maxLevel) {
      add('arts.json', where, `learnLevel ${art.learnLevel} acima do LV máximo ${maxLevel}`);
    }
    // Artes normais precisam caber nos comandos do LV em que podem ser aprendidas,
    // no pior caso (sem bônus de DES). Supremas ganham espaços extras com Ímpeto cheio.
    if (!art.supreme) {
      const slots = commandsPerTurn(cmd, art.learnLevel, 0, cls.commandBonus);
      if (art.sequence.length > slots) {
        add(
          'arts.json',
          where,
          `sequência de ${art.sequence.length} setas não cabe nos ${slots} comandos de ${cls.id} no LV ${art.learnLevel}`,
        );
      }
    }
  });

  // Mesma sequência duas vezes na mesma classe deixaria o parser ambíguo.
  for (const cls of classes) {
    const seqs = arts.filter((a) => a.classId === cls.id).map((a) => a.sequence.join(''));
    for (const seq of duplicates(seqs)) {
      add('arts.json', cls.id, `sequência ${seq} repetida na classe ${cls.id}`);
    }
  }

  // Toda classe jogável precisa de ao menos uma Arte no LV 1.
  for (const cls of classes) {
    if (!arts.some((a) => a.classId === cls.id && a.learnLevel === 1 && !a.supreme)) {
      add('arts.json', cls.id, `classe ${cls.id} sem Arte de LV 1`);
    }
  }
  issues.push(...worldIssues(data));
  return issues;
}

/** Ids de diálogo repetidos entre arquivos diferentes. */
function dialogueFileIssues(files: Readonly<Record<string, unknown>>): DataIssue[] {
  const ids = DIALOGUE_FILES.flatMap((f) => Object.keys((files[f] as DialoguesFile).dialogues));
  return duplicates(ids).map((id) => ({
    file: 'dialogues/',
    path: id,
    message: 'id de diálogo repetido em mais de um arquivo',
  }));
}

/** Regras do mundo: NPCs, diálogos, regiões e início do jogo. */
function worldIssues(data: GameData): DataIssue[] {
  const issues: DataIssue[] = [];
  const add = (file: string, path: string, message: string) => issues.push({ file, path, message });
  const npcIds = new Set(data.npcs.npcs.map((n) => n.id));
  for (const id of duplicates(data.npcs.npcs.map((n) => n.id)))
    add('npcs.json', id, 'id duplicado');
  for (const npc of data.npcs.npcs) {
    if (!(npc.dialogue in data.dialogues)) {
      add('npcs.json', npc.id, `diálogo "${npc.dialogue}" não existe`);
    }
  }
  for (const [id, def] of Object.entries(data.dialogues)) {
    for (const link of brokenLinks(def)) add('dialogues/', id, `ligação quebrada: ${link}`);
    for (const [nodeId, node] of Object.entries(def.nodes)) {
      if (node.type === 'branch') continue;
      const sp = node.speaker;
      if (sp !== 'player' && sp !== 'narrator' && !npcIds.has(sp)) {
        add('dialogues/', `${id}.${nodeId}`, `quem fala ("${sp}") não é NPC, player nem narrator`);
      }
    }
  }
  const regions = data.regions.regions;
  for (const id of duplicates(regions.map((r) => r.id))) add('regions.json', id, 'id duplicado');
  const start = data.newGame.startLocation;
  const region = regions.find((r) => r.id === start.regionId);
  if (!region) add('newgame.json', '.startLocation', `região "${start.regionId}" não existe`);
  else if (!region.maps.includes(start.mapId)) {
    add('newgame.json', '.startLocation', `mapa "${start.mapId}" não é da região ${region.id}`);
  }
  if (data.world.movement.runTilesPerSec < data.world.movement.walkTilesPerSec) {
    add('world.json', '.movement', 'correr deve ser mais rápido que andar');
  }
  if (data.world.npcWander.pauseMaxMs < data.world.npcWander.pauseMinMs) {
    add('world.json', '.npcWander', 'pauseMaxMs menor que pauseMinMs');
  }
  return issues;
}

/** Valida tudo: schemas por arquivo + regras cruzadas. */
export function validateGameData(files: Readonly<Record<string, unknown>>): DataIssue[] {
  const issues = validateFiles(files);
  if (issues.length > 0) return issues;
  return [...crossCheck(assembleGameData(files)), ...dialogueFileIssues(files)];
}

export function formatIssues(issues: readonly DataIssue[]): string {
  return issues.map((i) => `  ✗ ${i.file}${i.path ? ` ${i.path}` : ''}: ${i.message}`).join('\n');
}
