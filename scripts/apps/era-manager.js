/**
 * Arkhron - Timeline | Eras (períodos que cobrem vários eventos)
 */

import { MAX_ERA_LANES, TEMPLATES } from "../constants.js";
import { Store } from "../store.js";
import { layoutEras, orderedEvents } from "../logic.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;

export class EraManager extends ArkhronApp {
  constructor({ timelineId, ...options } = {}) {
    super({ ...options, id: `arktl-eras-${timelineId}` });
    this.timelineId = timelineId;
  }

  static DEFAULT_OPTIONS = {
    classes: ["arktl-eras"],
    window: { icon: "fa-solid fa-layer-group", resizable: true },
    position: { width: 620, height: 560 },
    actions: {
      addEra: EraManager.#onAddEra,
      deleteEra: EraManager.#onDeleteEra
    }
  };

  static PARTS = { main: { template: TEMPLATES.ERA_MANAGER, scrollable: [".arktl-era-list"] } };

  get title() {
    const tl = Store.timeline(this.timelineId);
    return `${L("ARKTL.Eras.Title")}: ${tl?.name ?? ""}`;
  }

  async _prepareContext() {
    const tl = Store.timeline(this.timelineId);
    if (!tl) return { missing: true };
    const events = orderedEvents(tl);
    const { eras } = layoutEras(tl.eras, events, tl.color);
    const label = (e) => [e.dateText || (e.year ?? ""), e.title].filter(v => v !== "").join(" · ");
    return {
      tl,
      hasEvents: events.length > 0,
      maxLanes: MAX_ERA_LANES,
      eras: eras.map(era => ({
        ...era,
        incomplete: era.status === "incomplete",
        overflow: era.status === "overflow",
        startOptions: events.map(e => ({ id: e.id, label: label(e), selected: e.id === era.startId })),
        endOptions: events.map(e => ({ id: e.id, label: label(e), selected: e.id === era.endId }))
      }))
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    for (const row of this.$$(".arktl-era-row")) {
      const id = row.dataset.eraId;
      for (const input of row.querySelectorAll("[data-field]")) {
        input.addEventListener("change", ev => {
          const field = ev.currentTarget.dataset.field;
          Store.saveEra(this.timelineId, { id, [field]: ev.currentTarget.value });
        });
      }
    }
  }

  static async #onAddEra() {
    const tl = Store.timeline(this.timelineId);
    const events = tl ? orderedEvents(tl) : [];
    if (!events.length) return ui.notifications.warn(L("ARKTL.Eras.NeedEvents"));
    await Store.saveEra(this.timelineId, {
      name: L("ARKTL.Eras.NewName"),
      startId: events[0].id,
      endId: events[events.length - 1].id,
      color: tl.color
    });
  }

  static async #onDeleteEra(event, target) {
    const id = target.closest("[data-era-id]").dataset.eraId;
    await Store.deleteEra(this.timelineId, id);
  }
}
