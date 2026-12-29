/**
 * Arkhron - Timeline | Gerenciador (somente Mestre)
 */

import { MODULE_ID, SETTINGS, TEMPLATES } from "../constants.js";
import { Store } from "../store.js";
import { layoutEras, orderedEvents } from "../logic.js";
import { decorateEvent, monthNames } from "../view.js";
import { ArkhronApp } from "./base.js";
import { EventEditor } from "./event-editor.js";
import { TimelineConfig } from "./timeline-config.js";
import { TagManager } from "./tag-manager.js";
import { EraManager } from "./era-manager.js";
import { ImportExport } from "./import-export.js";
import { postEventToChat } from "../chat.js";
import { CalendariaBridge } from "../calendaria.js";

const L = ArkhronApp.L;

export class TimelineManager extends ArkhronApp {
  #selectedId = null;
  #search = "";
  #scrollTop = 0;

  static DEFAULT_OPTIONS = {
    id: "arktl-manager",
    classes: ["arktl-manager"],
    window: { title: "ARKTL.Manager.Title", icon: "fa-solid fa-timeline", resizable: true },
    position: { width: 1040, height: 680 },
    actions: {
      selectTimeline: TimelineManager.#onSelectTimeline,
      createTimeline: TimelineManager.#onCreateTimeline,
      configureTimeline: TimelineManager.#onConfigureTimeline,
      duplicateTimeline: TimelineManager.#onDuplicateTimeline,
      deleteTimeline: TimelineManager.#onDeleteTimeline,
      toggleTimelineVisible: TimelineManager.#onToggleTimelineVisible,
      manageTags: () => new TagManager().render({ force: true }),
      manageEras: TimelineManager.#onManageEras,
      importExport: () => new ImportExport().render({ force: true }),
      openViewer: TimelineManager.#onOpenViewer,
      broadcast: TimelineManager.#onBroadcast,
      toCalendaria: TimelineManager.#onToCalendaria,
      addEvent: TimelineManager.#onAddEvent,
      editEvent: TimelineManager.#onEditEvent,
      insertAfter: TimelineManager.#onInsertAfter,
      toggleHidden: TimelineManager.#onToggleHidden,
      chatEvent: TimelineManager.#onChatEvent,
      deleteEvent: TimelineManager.#onDeleteEvent,
      moveUp: TimelineManager.#onMoveUp,
      moveDown: TimelineManager.#onMoveDown,
      clearSearch: TimelineManager.#onClearSearch
    }
  };

  static PARTS = { main: { template: TEMPLATES.MANAGER, scrollable: [".arktl-event-list"] } };

  get title() { return L("ARKTL.Manager.Title"); }

  get selectedId() { return this.#selectedId; }

  select(id) {
    this.#selectedId = id;
    this.#scrollTop = 0;
    game.settings.set(MODULE_ID, SETTINGS.LAST_TIMELINE, id ?? "");
    return this.render();
  }

  async _prepareContext(options) {
    const data = Store.read();
    const timelines = data.timelines;
    if (!timelines.some(t => t.id === this.#selectedId)) {
      const last = game.settings.get(MODULE_ID, SETTINGS.LAST_TIMELINE);
      this.#selectedId = timelines.find(t => t.id === last)?.id ?? timelines[0]?.id ?? null;
    }
    const timeline = timelines.find(t => t.id === this.#selectedId) ?? null;
    const tagMap = new Map(data.tags.map(t => [t.id, t]));
    const months = monthNames();

    let events = [];
    let eraInfo = { eras: [], laneCount: 0 };
    if (timeline) {
      const ordered = orderedEvents(timeline);
      eraInfo = layoutEras(timeline.eras, ordered, timeline.color);
      events = await Promise.all(ordered.map((e, index) => decorateEvent(
        { ...e, isMysteryTitle: false, isMysteryText: false, isMysteryImg: false, isMysteryDate: false },
        { tagMap, timeline, months, enrich: false, index }
      )));
      // Trilhos coloridos das eras ao lado de cada evento.
      for (const ev of events) {
        ev.eraMarks = eraInfo.eras
          .filter(era => era.status === "ok" && ev.index >= era.start && ev.index <= era.end)
          .map(era => ({ name: era.name, color: era.color, lane: era.lane }));
      }
    }

    const counts = (t) => ({
      total: t.events.length,
      hidden: t.events.filter(e => e.hidden).length
    });

    return {
      timelines: timelines.map(t => ({
        id: t.id, name: t.name, visible: t.visible, active: t.id === this.#selectedId,
        color: t.color, ...counts(t),
        restricted: Object.keys(t.permissions ?? {}).length > 0
      })),
      timeline,
      events,
      search: this.#search,
      manual: timeline?.sortMode !== "chronological",
      brokenEras: eraInfo.eras.filter(e => e.status === "incomplete").length,
      hasTags: data.tags.length > 0,
      calendaria: CalendariaBridge.available
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    const list = this.$(".arktl-event-list");
    if (list && this.#scrollTop) list.scrollTop = this.#scrollTop;
    list?.addEventListener("scroll", () => { this.#scrollTop = list.scrollTop; }, { passive: true });

    // Busca: filtra no DOM para não perder o foco do campo.
    const search = this.$("input[name=search]");
    search?.addEventListener("input", ev => {
      this.#search = ev.currentTarget.value;
      this.#applySearch();
    });
    this.#applySearch();

    // Duplo clique abre o editor.
    for (const row of this.$$(".arktl-event-row")) {
      row.addEventListener("dblclick", ev => {
        if (ev.target.closest("button")) return;
        this.#openEditor(row.dataset.eventId);
      });
    }
    if (context.manual) this.#setupDrag();
  }

  #applySearch() {
    const term = this.#search.trim().toLowerCase();
    for (const row of this.$$(".arktl-event-row")) {
      const hay = row.dataset.search ?? "";
      row.classList.toggle("arktl-filtered", !!term && !hay.includes(term));
    }
  }

  #setupDrag() {
    const list = this.$(".arktl-event-list");
    if (!list) return;
    let dragging = null;
    let dropped = false;
    for (const row of this.$$(".arktl-event-row")) {
      const handle = row.querySelector(".arktl-drag");
      handle?.addEventListener("pointerdown", () => { row.draggable = true; });
      row.addEventListener("dragstart", ev => {
        dragging = row;
        dropped = false;
        row.classList.add("arktl-dragging");
        ev.dataTransfer.effectAllowed = "move";
        ev.dataTransfer.setData("text/plain", JSON.stringify({ arktlEvent: row.dataset.eventId }));
      });
      row.addEventListener("dragend", () => {
        row.draggable = false;
        row.classList.remove("arktl-dragging");
        dragging = null;
        if (!dropped) this.render(); // soltou fora da lista: volta à ordem salva
      });
    }
    list.addEventListener("dragover", ev => {
      if (!dragging) return;
      ev.preventDefault();
      const after = [...list.querySelectorAll(".arktl-event-row:not(.arktl-dragging)")].find(r => {
        const box = r.getBoundingClientRect();
        return ev.clientY < box.top + box.height / 2;
      });
      if (after) list.insertBefore(dragging, after);
      else list.appendChild(dragging);
    });
    list.addEventListener("drop", async ev => {
      if (!dragging) return;
      ev.preventDefault();
      dropped = true;
      const ids = [...list.querySelectorAll(".arktl-event-row")].map(r => r.dataset.eventId);
      await Store.reorderEvents(this.#selectedId, ids);
    });
  }

  #openEditor(eventId = null, afterId = null) {
    if (!this.#selectedId) return;
    const existing = eventId ? foundry.applications.instances?.get(`arktl-event-${eventId}`) : null;
    if (existing) return existing.render({ force: true });
    new EventEditor({ timelineId: this.#selectedId, eventId, afterId }).render({ force: true });
  }

  // ── Ações ─────────────────────────────────────────────────────────────

  static #onSelectTimeline(event, target) {
    this.select(target.closest("[data-timeline-id]").dataset.timelineId);
  }

  static async #onCreateTimeline() {
    const name = await ArkhronApp.askText("ARKTL.Manager.NewTimeline", "ARKTL.Common.Name");
    if (!name) return;
    const tl = await Store.createTimeline(name);
    this.select(tl.id);
  }

  static #onConfigureTimeline() {
    if (this.#selectedId) new TimelineConfig({ timelineId: this.#selectedId }).render({ force: true });
  }

  static async #onDuplicateTimeline() {
    if (!this.#selectedId) return;
    const copy = await Store.duplicateTimeline(this.#selectedId, L("ARKTL.Common.CopySuffix"));
    if (copy) this.select(copy.id);
  }

  static async #onDeleteTimeline() {
    const tl = Store.timeline(this.#selectedId);
    if (!tl) return;
    const ok = await ArkhronApp.confirm("ARKTL.Manager.DeleteTimeline", "ARKTL.Manager.DeleteTimelineConfirm", { name: tl.name });
    if (!ok) return;
    await Store.deleteTimeline(tl.id);
    this.#selectedId = null;
    this.render();
  }

  static async #onToggleTimelineVisible(event, target) {
    const id = target.closest("[data-timeline-id]")?.dataset.timelineId ?? this.#selectedId;
    const tl = Store.timeline(id);
    if (tl) await Store.updateTimeline(id, { visible: !tl.visible });
  }

  static #onManageEras() {
    if (this.#selectedId) new EraManager({ timelineId: this.#selectedId }).render({ force: true });
  }

  static #onOpenViewer() {
    game.modules.get(MODULE_ID).api.open(this.#selectedId);
  }

  static async #onBroadcast() {
    const tl = Store.timeline(this.#selectedId);
    if (!tl) return;
    if (!tl.visible && !Object.values(tl.permissions).some(Boolean)) {
      const ok = await ArkhronApp.confirm("ARKTL.Manager.Broadcast", "ARKTL.Manager.BroadcastHiddenConfirm", { name: tl.name });
      if (!ok) return;
      await Store.updateTimeline(tl.id, { visible: true });
    }
    game.modules.get(MODULE_ID).api.broadcast(tl.id);
  }

  static async #onToCalendaria() {
    const tl = Store.timeline(this.#selectedId);
    if (!tl || !CalendariaBridge.available) return ui.notifications.warn(L("ARKTL.Calendaria.Unavailable"));
    const sum = CalendariaBridge.summary(tl.id);
    if (!sum.ready) return ui.notifications.warn(L("ARKTL.Calendaria.NothingToSend"));
    const ok = await ArkhronApp.confirm("ARKTL.Calendaria.Title", "ARKTL.Calendaria.Confirm", {
      name: tl.name, ready: sum.ready, skipped: sum.skipped, linked: sum.linked
    });
    if (!ok) return;
    try {
      const r = await CalendariaBridge.exportTimeline(tl.id);
      const msg = L("ARKTL.Calendaria.Done", r);
      if (r.failed) ui.notifications.warn(msg); else ui.notifications.info(msg);
    } catch (err) {
      console.error(err);
      ui.notifications.error(L("ARKTL.Calendaria.Error"));
    }
  }

  static #onAddEvent() { this.#openEditor(); }

  static #onEditEvent(event, target) {
    this.#openEditor(target.closest("[data-event-id]").dataset.eventId);
  }

  static #onInsertAfter(event, target) {
    this.#openEditor(null, target.closest("[data-event-id]").dataset.eventId);
  }

  static async #onToggleHidden(event, target) {
    const id = target.closest("[data-event-id]").dataset.eventId;
    const ev = Store.timeline(this.#selectedId)?.events.find(e => e.id === id);
    if (ev) await Store.patchEvent(this.#selectedId, id, { hidden: !ev.hidden });
  }

  static async #onChatEvent(event, target) {
    const id = target.closest("[data-event-id]").dataset.eventId;
    await postEventToChat(this.#selectedId, id);
  }

  static async #onDeleteEvent(event, target) {
    const id = target.closest("[data-event-id]").dataset.eventId;
    const ev = Store.timeline(this.#selectedId)?.events.find(e => e.id === id);
    if (!ev) return;
    const ok = await ArkhronApp.confirm("ARKTL.Manager.DeleteEvent", "ARKTL.Manager.DeleteEventConfirm", { name: ev.title });
    if (ok) await Store.deleteEvent(this.#selectedId, id);
  }

  static async #move(app, target, delta) {
    const tl = Store.timeline(app.#selectedId);
    if (!tl) return;
    const ids = orderedEvents(tl).map(e => e.id);
    const id = target.closest("[data-event-id]").dataset.eventId;
    const i = ids.indexOf(id);
    const j = i + delta;
    if (i === -1 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    await Store.reorderEvents(tl.id, ids);
  }

  static #onMoveUp(event, target) { return TimelineManager.#move(this, target, -1); }
  static #onMoveDown(event, target) { return TimelineManager.#move(this, target, 1); }

  static #onClearSearch() {
    this.#search = "";
    const input = this.$("input[name=search]");
    if (input) input.value = "";
    this.#applySearch();
  }
}
