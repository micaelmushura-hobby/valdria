/**
 * Pilha de foco: só o overlay (ou cena) do topo recebe as ações do Input.
 * Abrir a ficha por cima do menu faz o menu parar de reagir às setas.
 */
import { getInput, type ActionEvent } from '../core/Input';

type Handler = (e: ActionEvent) => void;

const stack: { handler: Handler }[] = [];
let installed = false;

function install(): void {
  if (installed) return;
  installed = true;
  getInput().onAction((e) => stack.at(-1)?.handler(e));
}

/** Coloca um ouvinte no topo. Devolve a função que o remove (de onde estiver). */
export function pushFocus(handler: Handler): () => void {
  install();
  const entry = { handler };
  stack.push(entry);
  return () => {
    const i = stack.indexOf(entry);
    if (i >= 0) stack.splice(i, 1);
  };
}

/** true se `handler` é quem está no topo da pilha (ex.: andar só sem menu aberto). */
export function hasFocus(handler: Handler): boolean {
  return stack.at(-1)?.handler === handler;
}
