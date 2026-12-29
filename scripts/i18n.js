/**
 * Arkhron - Timeline | Idioma da interface
 *
 * Como nos outros módulos Arkhron, cada usuário escolhe o idioma do módulo nas configurações,
 * independentemente do idioma do Foundry. "auto" segue o idioma do Foundry.
 * As traduções escolhidas são mescladas em game.i18n no hook "i18nInit".
 */

import { MODULE_ID, SETTINGS } from "./constants.js";

export const LANGUAGES = Object.freeze({
  "pt-BR": "Português (Brasil)",
  en: "English",
  es: "Español",
  ru: "Русский",
  de: "Deutsch",
  fr: "Français",
  it: "Italiano"
});

let ready = Promise.resolve();

export function registerLanguageSetting() {
  game.settings.register(MODULE_ID, SETTINGS.LANGUAGE, {
    name: "Arkhron Timeline — Language / Idioma / Язык",
    hint: "Auto = Foundry • Português (Brasil) • English • Español • Русский • Deutsch • Français • Italiano",
    scope: "client",
    config: true,
    type: String,
    choices: { auto: "Auto (Foundry)", ...LANGUAGES },
    default: "auto",
    requiresReload: true
  });
}

/** Idioma efetivo do módulo para este usuário. */
export function moduleLanguage() {
  let choice = "auto";
  try { choice = game.settings.get(MODULE_ID, SETTINGS.LANGUAGE); } catch { choice = "auto"; }
  if (choice && choice !== "auto" && Object.hasOwn(LANGUAGES, choice)) return choice;
  const core = String(game.i18n?.lang ?? "en");
  if (Object.hasOwn(LANGUAGES, core)) return core;
  if (core.toLowerCase().startsWith("pt")) return "pt-BR";
  const base = core.split("-")[0];
  return Object.hasOwn(LANGUAGES, base) ? base : "en";
}

/** Carrega o arquivo do idioma escolhido e o mescla por cima das traduções do Foundry. */
export function applyModuleLanguage() {
  const lang = moduleLanguage();
  if (lang === game.i18n?.lang) return ready;
  ready = (async () => {
    try {
      const path = `modules/${MODULE_ID}/lang/${lang}.json`;
      const res = await fetch(foundry.utils.getRoute?.(path) ?? path);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      foundry.utils.mergeObject(game.i18n.translations, data, { inplace: true, insertKeys: true, overwrite: true });
    } catch (err) {
      console.warn(`${MODULE_ID} | Não foi possível carregar o idioma "${lang}".`, err);
    }
  })();
  return ready;
}

export function languageReady() {
  return ready;
}
