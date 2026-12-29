/**
 * Arkhron - Timeline | Armazenamento
 *
 * Todos os dados ficam numa única configuração de mundo (`arkhron-timeline.data`).
 * Só Mestres gravam. As gravações passam por uma fila para que duas ações rápidas
 * não sobrescrevam uma à outra.
 */

import { DEFAULT_TAGS, MODULE_ID, SETTINGS } from "./constants.js";
import {
  makeEra, makeEvent, makeTag, makeTimeline, normalizeData, sanitizeEras
} from "./logic.js";

let queue = Promise.resolve();
let warnedSize = false;

/** Acima disto (≈1,5 MB) avisamos: tudo vai numa única mensagem de socket ao salvar. */
const SIZE_WARNING = 1.5 * 1024 * 1024;

function raw() {
  return game.settings.get(MODULE_ID, SETTINGS.DATA);
}

export const Store = {
  /** Cópia normalizada dos dados. Pode ser alterada livremente por quem chamou. */
  read() {
    return normalizeData(foundry.utils.deepClone(raw() ?? {}));
  },

  /**
   * Altera os dados e grava. `mutator(data)` recebe uma cópia e pode retornar um valor.
   * @returns {Promise<*>} o valor retornado pelo mutator.
   */
  update(mutator) {
    const job = queue.then(async () => {
      if (!game.user.isGM) throw new Error(game.i18n.localize("ARKTL.Warn.GMOnly"));
      const data = this.read();
      const result = await mutator(data);
      const clean = normalizeData(data);
      const bytes = JSON.stringify(clean).length;
      if (bytes > SIZE_WARNING && !warnedSize) {
        warnedSize = true;
        ui.notifications.warn(game.i18n.format("ARKTL.Warn.LargeData", { size: (bytes / 1048576).toFixed(1) }));
      }
      await game.settings.set(MODULE_ID, SETTINGS.DATA, clean);
      return result;
    });
    queue = job.catch(() => {});
    return job;
  },

  /** Substitui todos os dados (usado pela importação). */
  replaceAll(data) {
    return this.update(d => {
      d.tags = data.tags;
      d.timelines = data.timelines;
    });
  },

  // ── Consulta ──────────────────────────────────────────────────────────

  timelines() { return this.read().timelines; },
  timeline(id) { return this.read().timelines.find(t => t.id === id) ?? null; },
  tags() { return this.read().tags; },

  // ── Primeira execução ────────────────────────────────────────────────

  async seedDefaults() {
    if (!game.user.isGM) return;
    const current = raw();
    if (current && (current.tags?.length || current.timelines?.length || current.seeded)) return;
    await this.update(d => {
      d.seeded = true;
      d.tags = DEFAULT_TAGS.map(t => makeTag({ label: game.i18n.localize(t.labelKey), color: t.color, icon: t.icon }));
    });
  },

  // ── Linhas do tempo ──────────────────────────────────────────────────

  createTimeline(name) {
    return this.update(d => {
      const tl = makeTimeline({ name });
      d.timelines.push(tl);
      return tl;
    });
  },

  updateTimeline(id, changes) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === id);
      if (!tl) return null;
      const merged = makeTimeline({ ...tl, ...changes, id: tl.id, events: tl.events, eras: tl.eras });
      Object.assign(tl, merged);
      return tl;
    });
  },

  deleteTimeline(id) {
    return this.update(d => {
      const before = d.timelines.length;
      d.timelines = d.timelines.filter(t => t.id !== id);
      return d.timelines.length < before;
    });
  },

  duplicateTimeline(id, suffix) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === id);
      if (!tl) return null;
      const copy = foundry.utils.deepClone(tl);
      const idMap = new Map();
      copy.id = foundry.utils.randomID();
      copy.name = `${tl.name}${suffix}`;
      copy.visible = false;
      for (const e of copy.events) {
        const newId = foundry.utils.randomID();
        idMap.set(e.id, newId);
        e.id = newId;
        e.calendariaId = "";
      }
      for (const era of copy.eras) {
        era.id = foundry.utils.randomID();
        era.startId = idMap.get(era.startId) ?? "";
        era.endId = idMap.get(era.endId) ?? "";
      }
      d.timelines.push(copy);
      return copy;
    });
  },

  // ── Eventos ──────────────────────────────────────────────────────────

  /** Cria ou atualiza um evento. Se `afterId` for passado, insere logo depois dele. */
  saveEvent(timelineId, eventData, { afterId = null } = {}) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === timelineId);
      if (!tl) return null;
      const idx = tl.events.findIndex(e => e.id === eventData.id);
      if (idx !== -1) {
        const ev = makeEvent({ ...tl.events[idx], ...eventData, id: tl.events[idx].id, sort: tl.events[idx].sort });
        tl.events[idx] = ev;
        return ev;
      }
      const ev = makeEvent({ ...eventData, id: undefined });
      const ordered = [...tl.events].sort((a, b) => a.sort - b.sort);
      const at = afterId ? ordered.findIndex(e => e.id === afterId) : -1;
      if (at === -1) ordered.push(ev);
      else ordered.splice(at + 1, 0, ev);
      ordered.forEach((e, i) => { e.sort = i; });
      tl.events = ordered;
      return ev;
    });
  },

  patchEvent(timelineId, eventId, changes) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === timelineId);
      const idx = tl?.events.findIndex(e => e.id === eventId) ?? -1;
      if (idx === -1) return null;
      const merged = foundry.utils.mergeObject(foundry.utils.deepClone(tl.events[idx]), changes, { inplace: false });
      tl.events[idx] = makeEvent({ ...merged, id: eventId });
      return tl.events[idx];
    });
  },

  deleteEvent(timelineId, eventId) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === timelineId);
      if (!tl) return false;
      const before = tl.events.length;
      tl.events = tl.events.filter(e => e.id !== eventId).sort((a, b) => a.sort - b.sort);
      tl.events.forEach((e, i) => { e.sort = i; });
      // A era não é apagada: a âncora fica vazia e o gerenciador de eras avisa.
      for (const era of tl.eras) {
        if (era.startId === eventId) era.startId = "";
        if (era.endId === eventId) era.endId = "";
      }
      return tl.events.length < before;
    });
  },

  reorderEvents(timelineId, orderedIds) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === timelineId);
      if (!tl) return false;
      const map = new Map(tl.events.map(e => [e.id, e]));
      const next = [];
      for (const id of orderedIds) {
        const e = map.get(id);
        if (e) { next.push(e); map.delete(id); }
      }
      next.push(...[...map.values()].sort((a, b) => a.sort - b.sort));
      next.forEach((e, i) => { e.sort = i; });
      tl.events = next;
      return true;
    });
  },

  // ── Eras ─────────────────────────────────────────────────────────────

  saveEra(timelineId, eraData) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === timelineId);
      if (!tl) return null;
      const ids = new Set(tl.events.map(e => e.id));
      const idx = tl.eras.findIndex(e => e.id === eraData.id);
      const era = sanitizeEras([makeEra({ ...(idx === -1 ? {} : tl.eras[idx]), ...eraData })], ids)[0];
      if (idx === -1) tl.eras.push(era);
      else tl.eras[idx] = era;
      return era;
    });
  },

  deleteEra(timelineId, eraId) {
    return this.update(d => {
      const tl = d.timelines.find(t => t.id === timelineId);
      if (!tl) return false;
      tl.eras = tl.eras.filter(e => e.id !== eraId);
      return true;
    });
  },

  // ── Etiquetas ────────────────────────────────────────────────────────

  saveTag(tagData) {
    return this.update(d => {
      const idx = d.tags.findIndex(t => t.id === tagData.id);
      const tag = makeTag({ ...(idx === -1 ? {} : d.tags[idx]), ...tagData });
      if (idx === -1) d.tags.push(tag);
      else d.tags[idx] = tag;
      return tag;
    });
  },

  deleteTag(tagId) {
    return this.update(d => {
      d.tags = d.tags.filter(t => t.id !== tagId);
      for (const tl of d.timelines) {
        for (const e of tl.events) e.tagIds = e.tagIds.filter(id => id !== tagId);
      }
      return true;
    });
  }
};
