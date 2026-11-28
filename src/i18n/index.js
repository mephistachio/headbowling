import en from './en.js';

const dictionaries = { en };
let locale = 'en';

export const SOURCE_LOCALE = 'en';

export function setLocale(next) {
  if (dictionaries[next]) locale = next;
  return locale;
}

export function getLocale() { return locale; }

export function hasKey(key) { return key in dictionaries[SOURCE_LOCALE]; }

/** Translate a key, falling back to English and then to the key itself. {name} placeholders are filled from params. */
export function t(key, params = {}) {
  const text = dictionaries[locale][key] ?? dictionaries[SOURCE_LOCALE][key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
}

export const headName = h => t(`head.${h.id}.name`);
export const headDesc = h => t(`head.${h.id}.desc`);
export const levelName = l => t(`level.${l.id}.name`);
