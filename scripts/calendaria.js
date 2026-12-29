/**
 * Arkhron - Timeline | Envio de eventos para o Calendaria
 *
 * Calendaria (Sayshal) expõe a API em `CALENDARIA.api`. Datas usam o ano de exibição e
 * mês e dia começando em 1, o mesmo formato dos campos numéricos do Timeline.
 * Cada evento guarda o id da nota criada (`calendariaId`), então enviar de novo atualiza
 * a nota em vez de duplicar.
 */

import { MODULE_ID } from "./constants.js";
import { Store } from "./store.js";
import { maskEvent } from "./logic.js";
import { textToHTML } from "./view.js";

export const CalendariaBridge = {
  /** API do Calendaria, se o módulo estiver ativo e pronto. */
  get api() {
    if (!game.modules.get("calendaria")?.active) return null;
    const api = globalThis.CALENDARIA?.api;
    return typeof api?.createNote === "function" ? api : null;
  },

  get available() {
    return !!this.api;
  },

  /** Quantos eventos podem ir (têm ano) e quantos ficam de fora. */
  summary(timelineId) {
    const tl = Store.timeline(timelineId);
    const events = tl?.events ?? [];
    const ready = events.filter(e => e.year !== null);
    return {
      total: events.length,
      ready: ready.length,
      skipped: events.length - ready.length,
      linked: ready.filter(e => e.calendariaId).length
    };
  },

  /** Dados da nota do Calendaria para um evento. */
  noteData(tl, ev, tagMap) {
    const playersSee = tl.visible || Object.values(tl.permissions ?? {}).some(Boolean);
    const visibility = ev.hidden || !playersSee ? "hidden" : "visible";
    // Nota visível para jogadores: o conteúdo vai mascarado como no visualizador.
    const shown = visibility === "visible" ? maskEvent(ev, false) : ev;
    const firstTag = ev.tagIds.map(id => tagMap.get(id)).find(Boolean);
    const icon = ev.icon || ev.tagIds.map(id => tagMap.get(id)?.icon).find(Boolean) || "fa-solid fa-timeline";
    const color = ev.color || firstTag?.color || tl.color;

    let content = shown.isMysteryText ? "" : textToHTML(shown.description);
    if (!shown.isMysteryText && ev.link) content += `<p>@UUID[${ev.link}]</p>`;
    content += `<p><em>${foundry.utils.escapeHTML?.(tl.name) ?? tl.name}</em></p>`;

    const date = {
      year: ev.year,
      month: ev.month ?? 1,
      day: ev.day ?? 1
    };
    const allDay = ev.hour === null;
    if (!allDay) Object.assign(date, { hour: ev.hour, minute: ev.minute ?? 0 });

    return {
      name: shown.isMysteryTitle ? "???" : ev.title,
      content,
      startDate: date,
      endDate: { ...date },
      allDay,
      icon,
      color,
      visibility,
      openSheet: false
    };
  },

  /**
   * Envia (cria ou atualiza) as notas de todos os eventos datados de uma linha do tempo.
   * Retorna { created, updated, skipped, failed }.
   */
  async exportTimeline(timelineId) {
    const api = this.api;
    if (!api) throw new Error("Calendaria indisponível");
    const data = Store.read();
    const tl = data.timelines.find(t => t.id === timelineId);
    if (!tl) throw new Error("Linha do tempo não encontrada");
    const tagMap = new Map(data.tags.map(t => [t.id, t]));
    const result = { created: 0, updated: 0, skipped: 0, failed: 0 };
    const ids = new Map();

    for (const ev of tl.events) {
      if (ev.year === null) { result.skipped++; continue; }
      const note = this.noteData(tl, ev, tagMap);
      try {
        let updated = null;
        if (ev.calendariaId) {
          let existing = null;
          try { existing = (await api.getNote?.(ev.calendariaId)) ?? null; } catch { existing = null; }
          if (existing) {
            const updates = { ...note };
            delete updates.openSheet;
            try { updated = await api.updateNote(ev.calendariaId, updates); } catch { updated = null; }
          }
        }
        if (updated) {
          result.updated++;
        } else {
          const page = await api.createNote(note);
          if (!page) { result.failed++; continue; }
          ids.set(ev.id, page.id ?? "");
          result.created++;
        }
      } catch (err) {
        console.error(`${MODULE_ID} | Falha ao enviar "${ev.title}" ao Calendaria`, err);
        result.failed++;
      }
    }

    if (ids.size) {
      await Store.update(d => {
        const t = d.timelines.find(x => x.id === timelineId);
        for (const e of t?.events ?? []) if (ids.has(e.id)) e.calendariaId = ids.get(e.id);
      });
    }
    return result;
  }
};
