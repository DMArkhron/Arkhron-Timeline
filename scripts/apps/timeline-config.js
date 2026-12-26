/**
 * Arkhron - Timeline | Configuração de uma linha do tempo
 */

import { DOT_SHAPES, LINE_STYLES, PALETTE, SORT_MODES, TEMPLATES } from "../constants.js";
import { Store } from "../store.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;

export class TimelineConfig extends ArkhronApp {
  static LIVE = false;

  constructor({ timelineId, ...options } = {}) {
    super({ ...options, id: `arktl-config-${timelineId}` });
    this.timelineId = timelineId;
  }

  static DEFAULT_OPTIONS = {
    classes: ["arktl-config"],
    tag: "form",
    window: { icon: "fa-solid fa-sliders" },
    position: { width: 520, height: "auto" },
    form: { handler: TimelineConfig.#onSubmit, closeOnSubmit: true },
    actions: { cancel: function () { this.close(); } }
  };

  static PARTS = { form: { template: TEMPLATES.TIMELINE_CONFIG } };

  get title() {
    const tl = Store.timeline(this.timelineId);
    return `${L("ARKTL.Config.Title")}: ${tl?.name ?? ""}`;
  }

  async _prepareContext() {
    const tl = Store.timeline(this.timelineId);
    const opt = (list, current, prefix) => list.map(value => ({ value, label: L(`${prefix}.${value}`), selected: value === current }));
    const players = game.users.filter(u => !u.isGM).map(u => {
      const p = tl?.permissions?.[u.id];
      return {
        id: u.id, name: u.name, color: u.color?.css ?? u.color ?? "#999",
        mode: p === true ? "show" : p === false ? "hide" : "default"
      };
    });
    return {
      tl,
      lineStyles: opt(LINE_STYLES, tl?.lineStyle, "ARKTL.LineStyle"),
      dotShapes: opt(DOT_SHAPES, tl?.dotShape, "ARKTL.DotShape"),
      sortModes: opt(SORT_MODES, tl?.sortMode, "ARKTL.SortMode"),
      palette: PALETTE,
      players,
      modes: ["default", "show", "hide"].map(value => ({ value, label: L(`ARKTL.Config.Perm.${value}`) }))
    };
  }

  static async #onSubmit(event, form, formData) {
    const obj = foundry.utils.expandObject(formData.object);
    const permissions = {};
    for (const [userId, mode] of Object.entries(obj.perm ?? {})) {
      if (mode === "show") permissions[userId] = true;
      else if (mode === "hide") permissions[userId] = false;
    }
    await Store.updateTimeline(this.timelineId, {
      name: obj.name,
      description: obj.description,
      visible: !!obj.visible,
      color: obj.color,
      lineStyle: obj.lineStyle,
      dotShape: obj.dotShape,
      sortMode: obj.sortMode,
      showEras: !!obj.showEras,
      permissions
    });
  }
}
