/**
 * Criação de personagem (roadmap Marco 1): nome, gênero (aparência básica) e classe.
 */
import type { ArtDef } from '../../schemas/arts';
import type { ClassDef } from '../../schemas/classes';
import type { ProgressionFile } from '../../schemas/progression';
import type { CharacterData, NewGameFile } from '../../schemas/save';
import { gainXp } from '../leveling/levelUp';
import { totalXpForLevel } from '../leveling/xp';
import { characterStats, emptyStats } from '../stats/derived';

export type Gender = 'm' | 'f';

/**
 * Classes que aparecem na criação. A secreta só aparece se desbloqueada no meta
 * (docs/09: nem como silhueta, nem "???").
 */
export function availableClasses(
  classes: readonly ClassDef[],
  unlockedClasses: readonly string[],
): ClassDef[] {
  return classes.filter((c) => !c.secret || unlockedClasses.includes(c.unlockFlag ?? c.id));
}

/**
 * Limpa o nome digitado: tira caracteres de controle, junta espaços, corta no
 * tamanho máximo. Vazio vira o nome padrão do gênero.
 */
export function sanitizeName(
  raw: string,
  gender: Gender,
  newGame: Pick<NewGameFile, 'defaultNames' | 'nameMaxLength'>,
): string {
  const cleaned = Array.from(
    raw
      // eslint-disable-next-line no-control-regex
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim(),
  )
    .slice(0, newGame.nameMaxLength)
    .join('')
    .trim();
  return cleaned.length > 0 ? cleaned : newGame.defaultNames[gender];
}

export interface CreateCharacterInput {
  id: string;
  name: string;
  gender: Gender;
  classDef: ClassDef;
  level: number;
}

/** Artes que o personagem já conhece ao nascer: as de LV 1 da classe (não Supremas). */
export function startingArts(classId: string, arts: readonly ArtDef[]): string[] {
  return arts
    .filter((a) => a.classId === classId && a.learnLevel === 1 && !a.supreme && !a.hidden)
    .map((a) => a.id);
}

export function createCharacter(
  input: CreateCharacterInput,
  arts: readonly ArtDef[],
  prog: ProgressionFile,
): CharacterData {
  const cls = input.classDef;
  let char: CharacterData = {
    id: input.id,
    name: input.name,
    gender: input.gender,
    classId: cls.id,
    level: 1,
    xp: 0,
    bondLevel: 0,
    baseStats: { ...cls.baseStats },
    allocated: emptyStats(),
    freePoints: 0,
    hp: 0,
    pe: 0,
    equipment: {},
    ecoSlots: Array.from({ length: cls.ecoSlots }, () => null),
    arts: startingArts(cls.id, arts),
  };
  if (input.level > 1) {
    char = gainXp(char, totalXpForLevel(prog.xpCurve, input.level), cls, prog).character;
  }
  const { derived } = characterStats(char, cls, prog);
  return { ...char, hp: derived.hpMax, pe: derived.peMax };
}
