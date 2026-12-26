/**
 * Arkhron - Timeline | Preparação de dados para os templates
 */

import { Compat } from "./compat.js";
import { DEFAULT_COLOR, MYSTERY_IMG } from "./constants.js";
import { escapeHTML, formatEventDate, glassStyle } from "./logic.js";

/** Texto puro → HTML seguro (quebras de linha viram parágrafos), pronto para o enrichHTML. */
export function textToHTML(text) {
  const s = String(text ?? "").trim();
  if (!s) return "";
  return s.split(/\n{2,}/).map(p => `<p>${escapeHTML(p).replace(/\n/g, "<br>")}</p>`).join("");
}

/** Nomes dos meses do calendário do mundo, se houver (V13+). */
export function monthNames() {
  try {
    const values = game.time?.calendar?.months?.values ?? [];
    return values.map(m => game.i18n.localize(m.name ?? ""));
  } catch {
    return [];
  }
}

/** Modelos de data traduzidos para o idioma do usuário. */
export function dateFormats() {
  return {
    dayMonthYear: game.i18n.localize("ARKTL.Date.DayMonthYear"),
    monthYear: game.i18n.localize("ARKTL.Date.MonthYear")
  };
}

export function isVideo(src) {
  return /\.(webm|mp4|m4v|ogv)$/i.test(src ?? "");
}

/**
 * Hidrata um evento (já mascarado, se for para jogador) com tudo que o template precisa.
 */
export async function decorateEvent(e, { tagMap, timeline, months, enrich = true, index = 0 }) {
  const tags = (e.tagIds ?? []).map(id => tagMap.get(id)).filter(Boolean)
    .map(t => ({ ...t, style: glassStyle(t.color) }));
  const firstIconTag = tags.find(t => t.icon);
  const accent = e.color || tags[0]?.color || timeline.color || DEFAULT_COLOR;
  const icon = e.icon || firstIconTag?.icon || "";

  let linkName = "";
  if (e.link) {
    try { linkName = fromUuidSync(e.link)?.name ?? ""; } catch { linkName = ""; }
  }

  return {
    ...e,
    index,
    side: index % 2 === 0 ? "up" : "down",
    tags,
    accent,
    icon,
    displayDate: e.isMysteryDate ? "???" : formatEventDate(e, { monthNames: months, formats: dateFormats() }),
    displayTitle: e.isMysteryTitle ? "???" : e.title,
    displayImg: e.isMysteryImg ? MYSTERY_IMG : e.img,
    imgIsVideo: !e.isMysteryImg && isVideo(e.img),
    focusStyle: `object-position: ${e.imgFocus?.x ?? 50}% ${e.imgFocus?.y ?? 50}%;`,
    descriptionHTML: enrich ? await Compat.enrichHTML(textToHTML(e.description)) : "",
    hasMystery: Object.values(e.mystery ?? {}).some(Boolean),
    linkName,
    linkHTML: enrich && e.link ? await Compat.enrichHTML(`@UUID[${e.link}]{${(linkName || "?").replace(/[{}\[\]]/g, "")}}`) : "",
    accentStyle: `--arktl-accent: ${accent};`
  };
}
