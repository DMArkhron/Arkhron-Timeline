/**
 * Arkhron - Timeline | Etiquetas (com ícones)
 */

import { ICONS, PALETTE, TEMPLATES } from "../constants.js";
import { Store } from "../store.js";
import { glassStyle } from "../logic.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;

export class TagManager extends ArkhronApp {
  static DEFAULT_OPTIONS = {
    id: "arktl-tags",
    classes: ["arktl-tags"],
    window: { icon: "fa-solid fa-tags", resizable: true },
    position: { width: 560, height: 620 },
    actions: {
      addTag: TagManager.#onAddTag,
      deleteTag: TagManager.#onDeleteTag,
      openIcons: TagManager.#onOpenIcons,
      setIcon: TagManager.#onSetIcon
    }
  };

  static PARTS = { main: { template: TEMPLATES.TAG_MANAGER, scrollable: [".arktl-tag-list"] } };

  /** Etiqueta cujo seletor de ícones está aberto. */
  #iconsFor = null;

  get title() { return L("ARKTL.Tags.Title"); }

  async _prepareContext() {
    const data = Store.read();
    const usage = new Map();
    for (const tl of data.timelines) for (const e of tl.events) for (const id of e.tagIds) usage.set(id, (usage.get(id) ?? 0) + 1);
    return {
      tags: data.tags
        .map(t => ({ ...t, style: glassStyle(t.color), uses: usage.get(t.id) ?? 0, iconsOpen: this.#iconsFor === t.id }))
        .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang)),
      icons: ICONS,
      palette: PALETTE
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    for (const row of this.$$(".arktl-tag-row")) {
      const id = row.dataset.tagId;
      row.querySelector("input[name=label]")?.addEventListener("change", ev => {
        const label = ev.currentTarget.value.trim();
        if (label) Store.saveTag({ id, label });
      });
      row.querySelector("input[name=color]")?.addEventListener("change", ev => {
        Store.saveTag({ id, color: ev.currentTarget.value });
      });
    }
    const newLabel = this.$("input[name=newLabel]");
    newLabel?.addEventListener("keydown", ev => {
      if (ev.key === "Enter") { ev.preventDefault(); TagManager.#onAddTag.call(this); }
    });
  }

  static async #onAddTag() {
    const label = this.$("input[name=newLabel]")?.value.trim();
    if (!label) return ui.notifications.warn(L("ARKTL.Tags.NeedLabel"));
    const exists = Store.tags().some(t => t.label.toLowerCase() === label.toLowerCase());
    if (exists) return ui.notifications.warn(L("ARKTL.Tags.Duplicate"));
    const color = this.$("input[name=newColor]")?.value;
    await Store.saveTag({ label, color, icon: "fa-solid fa-circle-exclamation" });
  }

  static async #onDeleteTag(event, target) {
    const id = target.closest("[data-tag-id]").dataset.tagId;
    const tag = Store.tags().find(t => t.id === id);
    if (!tag) return;
    const ok = await ArkhronApp.confirm("ARKTL.Tags.Delete", "ARKTL.Tags.DeleteConfirm", { name: tag.label });
    if (ok) await Store.deleteTag(id);
  }

  static #onOpenIcons(event, target) {
    const id = target.closest("[data-tag-id]").dataset.tagId;
    this.#iconsFor = this.#iconsFor === id ? null : id;
    this.render();
  }

  static async #onSetIcon(event, target) {
    const id = target.closest("[data-tag-id]").dataset.tagId;
    this.#iconsFor = null;
    await Store.saveTag({ id, icon: target.dataset.icon ?? "" });
  }
}
