/**
 * Carrega os JSON de src/data, valida (Zod + regras cruzadas) e expõe getters tipados.
 * Os dados do núcleo vão no bundle; dados por região serão carregados sob demanda
 * em marcos futuros.
 */
import artsJson from '../data/arts.json';
import classesJson from '../data/classes.json';
import i18nPtBr from '../data/i18n/pt-BR.json';
import newGameJson from '../data/newgame.json';
import battleJson from '../data/battle.json';
import dialoguesVilaMare from '../data/dialogues/vila_mare.json';
import enemiesJson from '../data/enemies.json';
import npcsJson from '../data/npcs.json';
import progressionJson from '../data/progression.json';
import regionsJson from '../data/regions.json';
import statusesJson from '../data/statuses.json';
import worldJson from '../data/world.json';
import type {
  BattleFile,
  EnemyDef,
  StatusDef,
  DialogueDef,
  NpcDef,
  RegionDef,
  WorldFile,
  ArtDef,
  ClassDef,
  DataIssue,
  GameData,
  NewGameFile,
  ProgressionFile,
} from '../schemas';
import { assembleGameData, validateGameData } from '../schemas';

/** Os arquivos embutidos, com o mesmo caminho usado em DATA_SCHEMAS. */
export const BUNDLED_FILES: Readonly<Record<string, unknown>> = {
  'classes.json': classesJson,
  'arts.json': artsJson,
  'progression.json': progressionJson,
  'newgame.json': newGameJson,
  'i18n/pt-BR.json': i18nPtBr,
  'world.json': worldJson,
  'regions.json': regionsJson,
  'npcs.json': npcsJson,
  'dialogues/vila_mare.json': dialoguesVilaMare,
  'enemies.json': enemiesJson,
  'statuses.json': statusesJson,
  'battle.json': battleJson,
};

export class DataValidationError extends Error {
  constructor(readonly issues: DataIssue[]) {
    super(`Dados inválidos (${issues.length} problema(s))`);
    this.name = 'DataValidationError';
  }
}

let data: GameData | undefined;

/**
 * Inicializa o registro. Com `validate` (padrão em modo dev), roda todos os
 * schemas e lança DataValidationError se algo estiver errado.
 */
export function initData(
  options: { files?: Readonly<Record<string, unknown>>; validate?: boolean } = {},
): GameData {
  const files = options.files ?? BUNDLED_FILES;
  const validate = options.validate ?? import.meta.env.DEV;
  if (validate) {
    const issues = validateGameData(files);
    if (issues.length > 0) throw new DataValidationError(issues);
  }
  data = assembleGameData(files);
  return data;
}

function get(): GameData {
  if (!data) throw new Error('DataRegistry: chame initData() antes de ler os dados');
  return data;
}

export const Data = {
  get all(): GameData {
    return get();
  },
  classes(options: { includeSecret?: boolean } = {}): readonly ClassDef[] {
    const list = get().classes.classes;
    return options.includeSecret ? list : list.filter((c) => !c.secret);
  },
  classById(id: string): ClassDef {
    const found = get().classes.classes.find((c) => c.id === id);
    if (!found) throw new Error(`Classe desconhecida: ${id}`);
    return found;
  },
  artsByClass(classId: string): readonly ArtDef[] {
    return get().arts.arts.filter((a) => a.classId === classId);
  },
  artById(id: string): ArtDef {
    const found = get().arts.arts.find((a) => a.id === id);
    if (!found) throw new Error(`Arte desconhecida: ${id}`);
    return found;
  },
  progression(): ProgressionFile {
    return get().progression;
  },
  newGame(): NewGameFile {
    return get().newGame;
  },
  world(): WorldFile {
    return get().world;
  },
  region(id: string): RegionDef {
    const found = get().regions.regions.find((r) => r.id === id);
    if (!found) throw new Error(`Região desconhecida: ${id}`);
    return found;
  },
  regionOfMap(mapId: string): RegionDef {
    const found = get().regions.regions.find((r) => r.maps.includes(mapId));
    if (!found) throw new Error(`Mapa sem região: ${mapId}`);
    return found;
  },
  npc(id: string): NpcDef {
    const found = get().npcs.npcs.find((n) => n.id === id);
    if (!found) throw new Error(`NPC desconhecido: ${id}`);
    return found;
  },
  enemy(id: string): EnemyDef {
    const found = get().enemies.enemies.find((e) => e.id === id);
    if (!found) throw new Error(`Inimigo desconhecido: ${id}`);
    return found;
  },
  status(id: string): StatusDef {
    const found = get().statuses.statuses.find((s) => s.id === id);
    if (!found) throw new Error(`Status desconhecido: ${id}`);
    return found;
  },
  battle(): BattleFile {
    return get().battle;
  },
  dialogue(id: string): DialogueDef {
    const found = get().dialogues[id];
    if (!found) throw new Error(`Diálogo desconhecido: ${id}`);
    return found;
  },
};

/** Só para testes. */
export function resetData(): void {
  data = undefined;
}
