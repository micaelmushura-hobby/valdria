/** Dados reais validados para os testes de sistemas. */
import { BUNDLED_FILES } from '../src/core/DataRegistry';
import type { ArtsFile, ClassDef, ClassesFile, NewGameFile, ProgressionFile } from '../src/schemas';
import { createCharacter } from '../src/systems/character/create';

export const prog = BUNDLED_FILES['progression.json'] as ProgressionFile;
export const classes = (BUNDLED_FILES['classes.json'] as ClassesFile).classes;
export const arts = (BUNDLED_FILES['arts.json'] as ArtsFile).arts;
export const newGame = BUNDLED_FILES['newgame.json'] as NewGameFile;

export function cls(id: string): ClassDef {
  const found = classes.find((c) => c.id === id);
  if (!found) throw new Error(id);
  return found;
}

export function makeChar(classId = 'brigador', level = 1) {
  return createCharacter(
    { id: 'protagonist', name: 'Cauã', gender: 'm', classDef: cls(classId), level },
    arts,
    prog,
  );
}

import type { EnemiesFile, StatusesFile } from '../src/schemas';
import type { BattleRules } from '../src/systems/battle/types';

export const enemies = (BUNDLED_FILES['enemies.json'] as EnemiesFile).enemies;
export const statuses = (BUNDLED_FILES['statuses.json'] as StatusesFile).statuses;

export function enemy(id: string) {
  const found = enemies.find((e) => e.id === id);
  if (!found) throw new Error(id);
  return found;
}

export const rules: BattleRules = {
  prog,
  statuses,
  classById: cls,
  artsByClass: (id) => arts.filter((a) => a.classId === id),
};
