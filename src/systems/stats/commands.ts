/**
 * Quantas setas um personagem pode digitar por turno (docs/03 §2):
 *   COMANDOS = clamp(base + floor((LV-1)/levelsPerCommand) + floor(DES/desPerCommand) + commandBonus)
 * Todas as constantes vêm de progression.json (derived.commands).
 */

export interface CommandsParams {
  base: number;
  levelsPerCommand: number;
  desPerCommand: number;
  max: number;
  min: number;
}

export function commandsPerTurn(
  params: CommandsParams,
  level: number,
  des: number,
  commandBonus: number,
): number {
  const raw =
    params.base +
    Math.floor((level - 1) / params.levelsPerCommand) +
    Math.floor(des / params.desPerCommand) +
    commandBonus;
  return Math.min(params.max, Math.max(params.min, raw));
}
