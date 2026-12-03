/**
 * Executa um diálogo (grafo de nós) de forma pura: avalia condições, resolve
 * texto por gênero e {player}, e informa mudanças de flags por callback.
 */
import type {
  Condition,
  DialogueDef,
  DialogueNode,
  DialogueText,
  FlagValue,
} from '../../schemas/dialogue';

export interface DialogueContext {
  flags: Readonly<Record<string, FlagValue>>;
  isNight: boolean;
  gender: 'm' | 'f';
  playerName: string;
}

export type DialogueView =
  | { kind: 'line'; speaker: string; text: string }
  | { kind: 'choice'; speaker: string; text: string; options: string[] }
  | { kind: 'end' };

/** Evita laço infinito em diálogos com ramos circulares. */
const MAX_HOPS = 64;

export function evaluate(cond: Condition, ctx: DialogueContext): boolean {
  if ('all' in cond) return cond.all.every((c) => evaluate(c, ctx));
  if ('any' in cond) return cond.any.some((c) => evaluate(c, ctx));
  if ('not' in cond) return !evaluate(cond.not, ctx);
  if ('time' in cond) return cond.time === 'night' ? ctx.isNight : !ctx.isNight;
  const value = ctx.flags[cond.flag];
  if (cond.eq !== undefined) return value === cond.eq;
  if (cond.ne !== undefined) return value !== cond.ne;
  if (cond.gte !== undefined) return typeof value === 'number' && value >= cond.gte;
  if (cond.lt !== undefined) return typeof value === 'number' && value < cond.lt;
  // Só o nome da flag: verdadeira se existir e não for false/0/"".
  return Boolean(value);
}

export function resolveText(text: DialogueText, ctx: DialogueContext): string {
  const raw = typeof text === 'string' ? text : text[ctx.gender];
  return raw.replaceAll('{player}', ctx.playerName);
}

export class DialogueRunner {
  private nodeId: string | undefined;
  private flags: Record<string, FlagValue>;
  private current: DialogueView = { kind: 'end' };

  constructor(
    private readonly def: DialogueDef,
    private readonly ctx: DialogueContext,
    private readonly onSet: (changes: Record<string, FlagValue>) => void = () => undefined,
  ) {
    this.flags = { ...ctx.flags };
    this.enter(def.start);
  }

  get view(): DialogueView {
    return this.current;
  }

  /** Avança: numa fala, ignora `choice`; numa escolha, `choice` é obrigatório. */
  advance(choice?: number): DialogueView {
    const node = this.nodeId ? this.def.nodes[this.nodeId] : undefined;
    if (!node) return this.current;
    if (node.type === 'line') this.enter(node.next);
    else if (node.type === 'choice') {
      const option = choice === undefined ? undefined : node.options[choice];
      if (!option) return this.current;
      if (option.set) this.apply(option.set);
      this.enter(option.next);
    }
    return this.current;
  }

  private apply(changes: Record<string, FlagValue>): void {
    Object.assign(this.flags, changes);
    this.onSet(changes);
  }

  private context(): DialogueContext {
    return { ...this.ctx, flags: this.flags };
  }

  private enter(id: string | undefined): void {
    let nextId = id;
    for (let hop = 0; hop < MAX_HOPS; hop++) {
      const node: DialogueNode | undefined = nextId ? this.def.nodes[nextId] : undefined;
      this.nodeId = nextId;
      if (!node) {
        this.current = { kind: 'end' };
        return;
      }
      if (node.type === 'branch') {
        nextId = node.cases.find((c) => evaluate(c.if, this.context()))?.next ?? node.else;
        continue;
      }
      if (node.type === 'line' && node.set) this.apply(node.set);
      const ctx = this.context();
      this.current =
        node.type === 'line'
          ? { kind: 'line', speaker: node.speaker, text: resolveText(node.text, ctx) }
          : {
              kind: 'choice',
              speaker: node.speaker,
              text: resolveText(node.text, ctx),
              options: node.options.map((o) => resolveText(o.text, ctx)),
            };
      return;
    }
    this.nodeId = undefined;
    this.current = { kind: 'end' };
  }
}
