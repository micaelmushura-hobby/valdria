/** Descanso (cama, fogueira): recupera PV e PE. */
import type { ClassDef, ProgressionFile } from '../../schemas';
import type { CharacterData } from '../../schemas/save';
import { characterStats } from '../stats/derived';

export function restoreCharacter(
  char: CharacterData,
  cls: ClassDef,
  prog: ProgressionFile,
): CharacterData {
  const { derived } = characterStats(char, cls, prog);
  return { ...char, hp: derived.hpMax, pe: derived.peMax };
}
