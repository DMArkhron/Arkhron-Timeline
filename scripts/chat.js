/**
 * Arkhron - Timeline | Cartão de evento no chat
 */

import { TEMPLATES } from "./constants.js";
import { Compat } from "./compat.js";
import { Store } from "./store.js";
import { maskEvent } from "./logic.js";
import { decorateEvent, monthNames } from "./view.js";

/**
 * Publica um evento no chat. A mensagem é pública, então o conteúdo vai já mascarado
 * como um jogador o veria (mistério e eventos ocultos respeitados).
 */
export async function postEventToChat(timelineId, eventId) {
  const data = Store.read();
  const tl = data.timelines.find(t => t.id === timelineId);
  const raw = tl?.events.find(e => e.id === eventId);
  if (!raw) return;
  if (raw.hidden) {
    const { DialogV2 } = foundry.applications.api;
    const ok = await DialogV2.confirm({
      window: { title: game.i18n.localize("ARKTL.Chat.HiddenTitle") },
      content: `<p>${game.i18n.localize("ARKTL.Chat.HiddenConfirm")}</p>`,
      rejectClose: false
    });
    if (!ok) return;
  }
  const ev = await decorateEvent(maskEvent(raw, false), {
    tagMap: new Map(data.tags.map(t => [t.id, t])), timeline: tl, months: monthNames()
  });
  const content = await Compat.renderTemplate(TEMPLATES.CHAT_CARD, { ev, timelineName: tl.name, full: false });
  return Compat.postChat(content);
}
