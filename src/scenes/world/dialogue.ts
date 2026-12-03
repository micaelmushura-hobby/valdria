/** Liga o DialogueRunner (puro) ao estado do jogo e à caixa de diálogo. */
import { Data } from '../../core/DataRegistry';
import { GameState } from '../../core/GameState';
import { DialogueRunner } from '../../systems/dialogue/runner';
import { openDialogueBox, type Speaker } from '../../ui/DialogueBox';
import { npcLetter } from '../../utils/placeholders';

function speaker(id: string): Speaker | undefined {
  if (id === 'narrator') return undefined;
  if (id === 'player') {
    const leader = GameState.leader();
    return {
      name: leader.name,
      color: Data.classById(leader.classId).color,
      letter: leader.name.charAt(0).toUpperCase(),
    };
  }
  const npc = Data.npc(id);
  return {
    name: npc.name,
    color: npc.color,
    letter: npcLetter(npc.name),
  };
}

export function startDialogue(dialogueId: string, night: boolean, onEnd: () => void): () => void {
  const state = GameState.get();
  const leader = GameState.leader();
  const runner = new DialogueRunner(
    Data.dialogue(dialogueId),
    { flags: state.flags, isNight: night, gender: leader.gender, playerName: leader.name },
    (changes) => GameState.setFlags(changes),
  );
  return openDialogueBox({
    charsPerSecond: Data.world().dialogue.charsPerSecond,
    first: runner.view,
    speaker,
    advance: (choice) => runner.advance(choice),
    onEnd,
  });
}
