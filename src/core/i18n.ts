/**
 * Todo texto de interface passa por aqui (chaves em src/data/i18n/pt-BR.json).
 * Suporta interpolação `{nome}` e variantes de gênero `{ "m": "...", "f": "..." }`.
 */

export type Gender = 'm' | 'f';
export type GenderedText = { m: string; f: string };
export interface I18nDict {
  [key: string]: string | GenderedText | I18nDict;
}
export type TParams = Record<string, string | number>;

function isGendered(value: unknown): value is GenderedText {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as GenderedText).m === 'string' &&
    typeof (value as GenderedText).f === 'string' &&
    Object.keys(value).length === 2
  );
}

export interface Translator {
  (key: string, params?: TParams, gender?: Gender): string;
  has(key: string): boolean;
}

/** Cria um tradutor para um dicionário. Chave ausente devolve a própria chave. */
export function createTranslator(
  dict: I18nDict,
  onMissing?: (key: string) => void,
  defaultGender: Gender = 'm',
): Translator {
  const lookup = (key: string): string | GenderedText | undefined => {
    let node: string | GenderedText | I18nDict | undefined = dict;
    for (const part of key.split('.')) {
      if (typeof node !== 'object' || node === null || isGendered(node)) return undefined;
      node = node[part];
    }
    if (typeof node === 'string' || isGendered(node)) return node;
    return undefined;
  };

  const t = ((key: string, params?: TParams, gender: Gender = defaultGender) => {
    const entry = lookup(key);
    if (entry === undefined) {
      onMissing?.(key);
      return key;
    }
    const text = typeof entry === 'string' ? entry : entry[gender];
    if (!params) return text;
    return text.replace(/\{(\w+)\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    );
  }) as Translator;
  t.has = (key) => lookup(key) !== undefined;
  return t;
}

let current: Translator = createTranslator({});

export function initI18n(dict: I18nDict, onMissing?: (key: string) => void): void {
  current = createTranslator(dict, onMissing);
}

/** Tradução com o dicionário ativo. */
export function t(key: string, params?: TParams, gender?: Gender): string {
  return current(key, params, gender);
}
