/**
 * Arkhron - Timeline | Visualizador (jogadores e Mestre)
 */

import { MODULE_ID, SETTINGS, SLOT_WIDTH, TEMPLATES } from "../constants.js";
import { Compat } from "../compat.js";
import { Store } from "../store.js";
import { canUserSee, eventsForViewer, layoutEras } from "../logic.js";
import { decorateEvent, monthNames } from "../view.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;

export class TimelineViewer extends ArkhronApp {
  #selectedId = null;
  #filters = new Set();
  #search = "";
  #saveTimer = null;

  static DEFAULT_OPTIONS = {
    id: "arktl-viewer",
    classes: ["arktl-viewer"],
    window: { icon: "fa-solid fa-timeline", resizable: true },
    position: { width: 1200, height: 680 },
    actions: {
      toggleTag: TimelineViewer.#onToggleTag,
      clearFilters: TimelineViewer.#onClearFilters,
      openLink: TimelineViewer.#onOpenLink,
      showImage: TimelineViewer.#onShowImage,
      showDetails: TimelineViewer.#onShowDetails,
      scrollStart: function () { this.#scrollTo(0); },
      scrollEnd: function () { this.#scrollTo(Infinity); },
      editEvent: TimelineViewer.#onEditEvent,
      openManager: () => game.modules.get(MODULE_ID).api.manage()
    }
  };

  static PARTS = { main: { template: TEMPLATES.VIEWER } };

  get title() {
    const tl = this.#selectedId ? Store.timeline(this.#selectedId) : null;
    return tl ? `${L("ARKTL.Viewer.Title")}: ${tl.name}` : L("ARKTL.Viewer.Title");
  }

  selectTimeline(id) {
    if (id && id !== this.#selectedId) {
      this.#selectedId = id;
      this.#filters.clear();
      this.#search = "";
    }
  }

  async _prepareContext() {
    const isGM = game.user.isGM;
    const data = Store.read();
    const timelines = data.timelines.filter(t => canUserSee(t, game.user.id, isGM));
    if (!timelines.some(t => t.id === this.#selectedId)) this.#selectedId = timelines[0]?.id ?? null;
    const timeline = timelines.find(t => t.id === this.#selectedId) ?? null;
    if (!timeline) return { timelines: [], timeline: null, isGM };

    const tagMap = new Map(data.tags.map(t => [t.id, t]));
    const months = monthNames();
    const newestFirst = game.settings.get(MODULE_ID, SETTINGS.NEWEST_FIRST);
    const visible = eventsForViewer(timeline, { isGM, newestFirst });
    const events = await Promise.all(visible.map((e, index) => decorateEvent(e, { tagMap, timeline, months, index })));

    // Filtros: os elementos continuam no DOM (só marcados), para as eras não "pularem".
    const term = this.#search.trim().toLowerCase();
    for (const ev of events) {
      const byTag = !this.#filters.size || ev.tagIds.some(id => this.#filters.has(id));
      const hay = `${ev.displayTitle} ${ev.displayDate} ${ev.description}`.toLowerCase();
      ev.filtered = !byTag || (!!term && !hay.includes(term));
    }

    const usedTags = new Set(events.flatMap(e => e.tagIds));
    const filterTags = data.tags.filter(t => usedTags.has(t.id))
      .map(t => ({ ...t, active: this.#filters.has(t.id) }))
      .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));

    let eraLayer = null;
    if (timeline.showEras) {
      const { eras, laneCount } = layoutEras(timeline.eras, visible, timeline.color);
      const items = eras.filter(e => e.status === "ok").map(e => ({
        ...e,
        style: `left:${e.start * SLOT_WIDTH + 12}px; width:${(e.end - e.start + 1) * SLOT_WIDTH - 24}px; top:${e.lane * 26}px; --arktl-era:${e.color};`
      }));
      if (items.length) eraLayer = { items, height: laneCount * 26 };
    }

    return {
      isGM,
      timelines: timelines.map(t => ({ id: t.id, name: t.name, selected: t.id === timeline.id })),
      timeline,
      events,
      filterTags,
      hasFilters: this.#filters.size > 0 || !!term,
      search: this.#search,
      eraLayer,
      trackWidth: Math.max(events.length, 1) * SLOT_WIDTH,
      slotWidth: SLOT_WIDTH,
      lineClass: `arktl-line-${timeline.lineStyle}`,
      dotClass: `arktl-dot-${timeline.dotShape}`,
      lineColor: timeline.color
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.$("select[name=timeline]")?.addEventListener("change", ev => {
      this.selectTimeline(ev.currentTarget.value);
      this.render();
    });

    const search = this.$("input[name=search]");
    search?.addEventListener("input", ev => {
      this.#search = ev.currentTarget.value;
      this.#applySearch();
    });

    const scroller = this.$(".arktl-scroller");
    if (!scroller) return;

    // Restaura a posição salva por usuário e linha do tempo.
    const positions = game.settings.get(MODULE_ID, SETTINGS.VIEWER_SCROLL) ?? {};
    const saved = positions[this.#selectedId];
    if (Number.isFinite(saved)) scroller.scrollLeft = saved;

    scroller.addEventListener("scroll", () => this.#queueSaveScroll(scroller), { passive: true });

    // Roda do mouse rola na horizontal.
    scroller.addEventListener("wheel", ev => {
      const desc = ev.target.closest(".arktl-desc");
      if (desc && desc.scrollHeight > desc.clientHeight) return; // deixa a descrição rolar
      if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX)) {
        ev.preventDefault();
        scroller.scrollLeft += ev.deltaY;
      }
    }, { passive: false });

    // Arrastar para rolar. Usa captura de ponteiro no próprio elemento, então funciona
    // também quando a janela é destacada (pop-out da V14), sem depender de `document`.
    let start = null;
    scroller.addEventListener("pointerdown", ev => {
      if (ev.button !== 0 || ev.target.closest("button, a, input, select, img, video, .arktl-desc, [data-action]")) return;
      start = { x: ev.clientX, left: scroller.scrollLeft, id: ev.pointerId, dragging: false };
    });
    scroller.addEventListener("pointermove", ev => {
      if (!start || ev.pointerId !== start.id) return;
      const dx = ev.clientX - start.x;
      if (!start.dragging) {
        if (Math.abs(dx) < 4) return;
        // Só captura depois de mover: um clique simples continua chegando ao elemento clicado.
        start.dragging = true;
        scroller.setPointerCapture?.(ev.pointerId);
        scroller.classList.add("arktl-grabbing");
      }
      scroller.scrollLeft = start.left - dx;
    });
    const stop = () => {
      if (!start) return;
      if (start.dragging) scroller.releasePointerCapture?.(start.id);
      start = null;
      scroller.classList.remove("arktl-grabbing");
    };
    scroller.addEventListener("pointerup", stop);
    scroller.addEventListener("pointercancel", stop);
  }

  #applySearch() {
    const term = this.#search.trim().toLowerCase();
    for (const el of this.$$(".arktl-slot")) {
      const tags = (el.dataset.tags ?? "").split(",").filter(Boolean);
      const byTag = !this.#filters.size || tags.some(id => this.#filters.has(id));
      const byText = !term || (el.dataset.search ?? "").includes(term);
      el.classList.toggle("arktl-dim", !(byTag && byText));
    }
  }

  #queueSaveScroll(scroller) {
    clearTimeout(this.#saveTimer);
    this.#saveTimer = setTimeout(() => {
      if (!this.#selectedId) return;
      const positions = { ...(game.settings.get(MODULE_ID, SETTINGS.VIEWER_SCROLL) ?? {}) };
      positions[this.#selectedId] = Math.round(scroller.scrollLeft);
      game.settings.set(MODULE_ID, SETTINGS.VIEWER_SCROLL, positions);
    }, 400);
  }

  #scrollTo(left) {
    const scroller = this.$(".arktl-scroller");
    if (!scroller) return;
    scroller.scrollTo({ left: left === Infinity ? scroller.scrollWidth : left, behavior: "smooth" });
  }

  _onClose(options) {
    clearTimeout(this.#saveTimer);
    super._onClose?.(options);
  }

  #findEvent(target) {
    const id = target.closest("[data-event-id]")?.dataset.eventId;
    const tl = Store.timeline(this.#selectedId);
    if (!tl || !id) return null;
    const ev = eventsForViewer(tl, { isGM: game.user.isGM }).find(e => e.id === id);
    return ev ? { tl, ev } : null;
  }

  // ── Ações ─────────────────────────────────────────────────────────────

  static #onToggleTag(event, target) {
    const id = target.dataset.tagId;
    if (this.#filters.has(id)) this.#filters.delete(id); else this.#filters.add(id);
    for (const chip of this.$$(`[data-action=toggleTag]`)) {
      chip.classList.toggle("active", this.#filters.has(chip.dataset.tagId));
    }
    this.#applySearch();
  }

  static #onClearFilters() {
    this.#filters.clear();
    this.#search = "";
    const input = this.$("input[name=search]");
    if (input) input.value = "";
    for (const chip of this.$$(`[data-action=toggleTag]`)) chip.classList.remove("active");
    this.#applySearch();
  }

  static #onOpenLink(event, target) {
    const found = this.#findEvent(target);
    if (found?.ev.link) Compat.openDocument(found.ev.link);
  }

  static #onShowImage(event, target) {
    const found = this.#findEvent(target);
    if (!found?.ev.img) return;
    Compat.showImage(found.ev.img, found.ev.title || found.tl.name);
  }

  static async #onShowDetails(event, target) {
    const found = this.#findEvent(target);
    if (!found) return;
    const { DialogV2 } = foundry.applications.api;
    const data = Store.read();
    const view = await decorateEvent(found.ev, {
      tagMap: new Map(data.tags.map(t => [t.id, t])), timeline: found.tl, months: monthNames()
    });
    const content = await Compat.renderTemplate(TEMPLATES.CHAT_CARD, { ev: view, full: true });
    DialogV2.prompt({
      classes: ["arkhron-timeline", "arktl-dialog", "arktl-details"],
      window: { title: view.displayTitle || L("ARKTL.Viewer.Details"), resizable: true },
      position: { width: 520 },
      content,
      ok: { label: L("ARKTL.Common.Close") },
      rejectClose: false
    });
  }

  static #onEditEvent(event, target) {
    if (!game.user.isGM) return;
    const id = target.closest("[data-event-id]")?.dataset.eventId;
    if (!id) return;
    import("./event-editor.js").then(({ EventEditor }) => {
      new EventEditor({ timelineId: this.#selectedId, eventId: id }).render({ force: true });
    });
  }
}
