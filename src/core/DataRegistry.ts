/**
 * Carrega os JSON de src/data, valida (Zod + regras cruzadas) e expõe getters tipados.
 * Os dados do núcleo vão no bundle; dados por região serão carregados sob demanda
 * em marcos futuros.
 */
import artsJson from '../data/arts.json';
import classesJson from '../data/classes.json';
import i18nPtBr from '../data/i18n/pt-BR.json';
import newGameJson from '../data/newgame.json';
import progressionJson from '../data/progression.json';
import type {
  ArtDef,
  ClassDef,
  DataIssue,
  GameData,
  NewGameFile,
  ProgressionFile,
} from '../schemas';
import { validateGameData } from '../schemas';

/** Os arquivos embutidos, com o mesmo caminho usado em DATA_SCHEMAS. */
export const BUNDLED_FILES: Readonly<Record<string, unknown>> = {
  'classes.json': classesJson,
  'arts.json': artsJson,
  'progression.json': progressionJson,
  'newgame.json': newGameJson,
  'i18n/pt-BR.json': i18nPtBr,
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
  data = {
    classes: files['classes.json'] as GameData['classes'],
    arts: files['arts.json'] as GameData['arts'],
    progression: files['progression.json'] as GameData['progression'],
    newGame: files['newgame.json'] as GameData['newGame'],
    i18n: files['i18n/pt-BR.json'] as GameData['i18n'],
  };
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
};

/** Só para testes. */
export function resetData(): void {
  data = undefined;
}
