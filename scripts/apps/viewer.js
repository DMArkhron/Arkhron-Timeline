/**
 * Arkhron - Timeline | Visualizador (jogadores e Mestre)
 */

import { MODULE_ID, SETTINGS, SLOT_WIDTH, TEMPLATES, ZOOM_LEVELS } from "../constants.js";
import { Compat } from "../compat.js";
import { Store } from "../store.js";
import { canUserSee, computePositions, eventsForViewer, layoutEras } from "../logic.js";
import { decorateEvent, monthNames } from "../view.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;
const ERA_ROW = 26;

/** Preferências do visualizador deste usuário (zoom e espaçamento). */
function readPrefs() {
  const p = game.settings.get(MODULE_ID, SETTINGS.VIEWER_PREFS) ?? {};
  const zoom = ZOOM_LEVELS.includes(p.zoom) ? p.zoom : 1;
  const spacing = p.spacing === "time" ? "time" : "uniform";
  return { zoom, spacing };
}

function writePrefs(changes) {
  return game.settings.set(MODULE_ID, SETTINGS.VIEWER_PREFS, { ...readPrefs(), ...changes });
}

export class TimelineViewer extends ArkhronApp {
  #selectedId = null;
  #tagFilters = new Set();
  #eraFilters = new Set();
  #search = "";
  #saveTimer = null;
  /** Ponto da linha (px sem zoom) e posição na tela que devem se manter depois de um zoom. */
  #anchor = null;

  static DEFAULT_OPTIONS = {
    id: "arktl-viewer",
    classes: ["arktl-viewer"],
    window: { icon: "fa-solid fa-timeline", resizable: true },
    position: { width: 1200, height: 680 },
    actions: {
      toggleTag: TimelineViewer.#onToggleTag,
      toggleEra: TimelineViewer.#onToggleEra,
      clearFilters: TimelineViewer.#onClearFilters,
      zoomIn: function () { this.#stepZoom(1); },
      zoomOut: function () { this.#stepZoom(-1); },
      zoomReset: function () { this.#setZoom(1); },
      setSpacing: TimelineViewer.#onSetSpacing,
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
      this.#tagFilters.clear();
      this.#eraFilters.clear();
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

    const prefs = readPrefs();
    const tagMap = new Map(data.tags.map(t => [t.id, t]));
    const months = monthNames();
    const newestFirst = game.settings.get(MODULE_ID, SETTINGS.NEWEST_FIRST);
    const visible = eventsForViewer(timeline, { isGM, newestFirst });
    const events = await Promise.all(visible.map((e, index) => decorateEvent(e, { tagMap, timeline, months, index })));

    // Posições: uniformes ou proporcionais ao tempo decorrido.
    const layout = computePositions(visible, { mode: prefs.spacing, slot: SLOT_WIDTH });
    events.forEach((ev, i) => { ev.x = layout.xs[i]; });

    // Eras: posicionadas pelas coordenadas dos eventos de início e fim.
    const { eras, laneCount } = layoutEras(timeline.eras, visible, timeline.color);
    const okEras = eras.filter(e => e.status === "ok");
    for (const ev of events) {
      ev.eraIds = okEras.filter(era => ev.index >= era.start && ev.index <= era.end).map(era => era.id);
    }
    for (const id of [...this.#eraFilters]) if (!okEras.some(e => e.id === id)) this.#eraFilters.delete(id);

    let eraLayer = null;
    if (timeline.showEras && okEras.length) {
      const items = okEras.map(e => {
        const left = layout.xs[e.start] + 12;
        const width = layout.xs[e.end] - layout.xs[e.start] + SLOT_WIDTH - 24;
        return { ...e, style: `left:${left}px; width:${width}px; top:${e.lane * ERA_ROW}px; --arktl-era:${e.color};` };
      });
      eraLayer = { items, height: laneCount * ERA_ROW };
    }

    // Filtros: os elementos continuam no DOM (só esmaecidos), para as eras não "pularem".
    for (const ev of events) ev.filtered = !this.#matches(ev.tagIds, ev.eraIds, `${ev.displayTitle} ${ev.displayDate} ${ev.description}`);

    const usedTags = new Set(events.flatMap(e => e.tagIds));
    const filterTags = data.tags.filter(t => usedTags.has(t.id))
      .map(t => ({ ...t, active: this.#tagFilters.has(t.id) }))
      .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang));
    const filterEras = okEras
      .sort((a, b) => a.start - b.start || a.lane - b.lane)
      .map(e => ({ id: e.id, name: e.name, color: e.color, active: this.#eraFilters.has(e.id) }));

    const zoomIndex = ZOOM_LEVELS.indexOf(prefs.zoom);
    return {
      isGM,
      timelines: timelines.map(t => ({ id: t.id, name: t.name, selected: t.id === timeline.id })),
      timeline,
      events,
      filterTags,
      filterEras,
      search: this.#search,
      eraLayer,
      breaks: layout.breaks.map(x => ({ x })),
      trackWidth: layout.width,
      zoom: prefs.zoom,
      zoomPercent: Math.round(prefs.zoom * 100),
      zoomBoxWidth: Math.ceil(layout.width * prefs.zoom),
      canZoomIn: zoomIndex < ZOOM_LEVELS.length - 1,
      canZoomOut: zoomIndex > 0,
      spacingTime: prefs.spacing === "time",
      slotWidth: SLOT_WIDTH,
      lineClass: `arktl-line-${timeline.lineStyle}`,
      dotClass: `arktl-dot-${timeline.dotShape}`,
      lineColor: timeline.color
    };
  }

  #matches(tagIds, eraIds, text) {
    const term = this.#search.trim().toLowerCase();
    const byTag = !this.#tagFilters.size || tagIds.some(id => this.#tagFilters.has(id));
    const byEra = !this.#eraFilters.size || eraIds.some(id => this.#eraFilters.has(id));
    const byText = !term || String(text).toLowerCase().includes(term);
    return byTag && byEra && byText;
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
      this.#applyFilters();
    });

    const scroller = this.$(".arktl-scroller");
    if (!scroller) return;

    // Posição: depois de um zoom, mantém o mesmo ponto no centro; senão, restaura a salva.
    if (this.#anchor !== null) {
      scroller.scrollLeft = Math.max(0, this.#anchor.point * context.zoom - this.#anchor.focus);
      this.#anchor = null;
    } else {
      const positions = game.settings.get(MODULE_ID, SETTINGS.VIEWER_SCROLL) ?? {};
      const saved = positions[this.#selectedId];
      if (Number.isFinite(saved)) scroller.scrollLeft = saved;
    }

    scroller.addEventListener("scroll", () => this.#queueSaveScroll(scroller), { passive: true });

    // Roda do mouse rola na horizontal; Ctrl + roda muda o zoom.
    scroller.addEventListener("wheel", ev => {
      if (ev.ctrlKey) {
        ev.preventDefault();
        this.#stepZoom(ev.deltaY < 0 ? 1 : -1, ev.clientX);
        return;
      }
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

  #applyFilters() {
    for (const el of this.$$(".arktl-slot")) {
      const tags = (el.dataset.tags ?? "").split(",").filter(Boolean);
      const eras = (el.dataset.eras ?? "").split(",").filter(Boolean);
      el.classList.toggle("arktl-dim", !this.#matches(tags, eras, el.dataset.search ?? ""));
    }
    for (const chip of this.$$("[data-action=toggleTag]")) chip.classList.toggle("active", this.#tagFilters.has(chip.dataset.tagId));
    for (const chip of this.$$("[data-action=toggleEra]")) chip.classList.toggle("active", this.#eraFilters.has(chip.dataset.eraId));
  }

  // ── Zoom ──────────────────────────────────────────────────────────────

  #stepZoom(direction, clientX = null) {
    const current = readPrefs().zoom;
    const i = ZOOM_LEVELS.indexOf(current);
    const next = ZOOM_LEVELS[Math.min(ZOOM_LEVELS.length - 1, Math.max(0, i + direction))];
    if (next !== current) this.#setZoom(next, clientX);
  }

  async #setZoom(zoom, clientX = null) {
    const scroller = this.$(".arktl-scroller");
    const current = readPrefs().zoom;
    if (scroller) {
      const box = scroller.getBoundingClientRect();
      const focus = clientX === null ? scroller.clientWidth / 2 : clientX - box.left;
      // Guarda o ponto da linha sob o foco (em px sem zoom) para mantê-lo no mesmo lugar.
      this.#anchor = { point: (scroller.scrollLeft + focus) / current, focus };
    }
    await writePrefs({ zoom });
    this.render();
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
    if (this.#tagFilters.has(id)) this.#tagFilters.delete(id); else this.#tagFilters.add(id);
    this.#applyFilters();
  }

  static #onToggleEra(event, target) {
    const id = target.dataset.eraId;
    if (this.#eraFilters.has(id)) this.#eraFilters.delete(id); else this.#eraFilters.add(id);
    this.#applyFilters();
  }

  static #onClearFilters() {
    this.#tagFilters.clear();
    this.#eraFilters.clear();
    this.#search = "";
    const input = this.$("input[name=search]");
    if (input) input.value = "";
    this.#applyFilters();
  }

  static async #onSetSpacing(event, target) {
    const spacing = target.dataset.spacing === "time" ? "time" : "uniform";
    if (spacing === readPrefs().spacing) return;
    await writePrefs({ spacing });
    this.render();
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
