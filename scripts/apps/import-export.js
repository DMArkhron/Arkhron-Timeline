/**
 * Arkhron - Timeline | Importar / Exportar (JSON) e migração do Timeline Builder
 */

import { MODULE_ID, TEMPLATES } from "../constants.js";
import { Store } from "../store.js";
import { applyImport, parseImportPayload } from "../logic.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;

export class ImportExport extends ArkhronApp {
  /** Itens lidos do arquivo, aguardando confirmação. */
  #pending = null;

  static DEFAULT_OPTIONS = {
    id: "arktl-import-export",
    classes: ["arktl-ie"],
    window: { icon: "fa-solid fa-file-import", resizable: true },
    position: { width: 560, height: "auto" },
    actions: {
      exportSelected: ImportExport.#onExport,
      toggleAll: ImportExport.#onToggleAll,
      importConfirm: ImportExport.#onImportConfirm,
      importCancel: function () { this.#pending = null; this.render(); },
      fromTimelineBuilder: ImportExport.#onFromTimelineBuilder
    }
  };

  static PARTS = { main: { template: TEMPLATES.IMPORT_EXPORT } };

  get title() { return L("ARKTL.IE.Title"); }

  async _prepareContext() {
    const existing = new Set(Store.timelines().map(t => t.id));
    const tbModule = game.modules.get("timeline-builder");
    return {
      timelines: Store.timelines().map(t => ({ id: t.id, name: t.name, count: t.events.length })),
      pending: this.#pending && {
        source: this.#pending.source,
        isTB: this.#pending.source === "timeline-builder",
        tagCount: this.#pending.tags.length,
        items: this.#pending.timelines.map(t => ({
          id: t.id, name: t.name, count: t.events.length, conflict: existing.has(t.id)
        }))
      },
      tbAvailable: !!tbModule?.active
    };
  }

  _onRender(context, options) {
    super._onRender?.(context, options);
    this.$("input[type=file]")?.addEventListener("change", ev => this.#readFile(ev.currentTarget.files?.[0]));
  }

  async #readFile(file) {
    if (!file) return;
    try {
      const text = await foundry.utils.readTextFromFile(file);
      this.#load(JSON.parse(text));
    } catch (err) {
      console.error(`${MODULE_ID} | Falha ao ler arquivo de importação`, err);
      ui.notifications.error(L("ARKTL.IE.ReadError"));
    }
  }

  #load(payload) {
    try {
      this.#pending = parseImportPayload(payload);
    } catch {
      return ui.notifications.error(L("ARKTL.IE.InvalidFile"));
    }
    if (!this.#pending.timelines.length) {
      this.#pending = null;
      return ui.notifications.warn(L("ARKTL.IE.Empty"));
    }
    this.render();
  }

  static #onToggleAll(event, target) {
    for (const cb of this.$$("input.arktl-export-check")) cb.checked = target.checked;
  }

  static #onExport() {
    const ids = this.$$("input.arktl-export-check:checked").map(cb => cb.value);
    if (!ids.length) return ui.notifications.warn(L("ARKTL.IE.SelectOne"));
    const data = Store.read();
    const timelines = data.timelines.filter(t => ids.includes(t.id));
    const usedTags = new Set(timelines.flatMap(t => t.events.flatMap(e => e.tagIds)));
    const payload = {
      moduleId: MODULE_ID,
      moduleVersion: game.modules.get(MODULE_ID)?.version ?? "",
      foundryVersion: game.version,
      exportedAt: new Date().toISOString(),
      tags: data.tags.filter(t => usedTags.has(t.id)),
      timelines
    };
    const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const filename = timelines.length === 1 ? `${slug(timelines[0].name) || "timeline"}.json` : `arkhron-timeline-${Date.now()}.json`;
    foundry.utils.saveDataToFile(JSON.stringify(payload, null, 2), "application/json", filename);
    ui.notifications.info(L("ARKTL.IE.Exported", { count: timelines.length }));
  }

  static async #onImportConfirm() {
    if (!this.#pending) return;
    const items = this.#pending.timelines.map(timeline => {
      const sel = this.$(`select[name="res-${timeline.id}"]`);
      return { timeline, resolution: sel?.value ?? "new" };
    });
    const next = applyImport(Store.read(), items, this.#pending.tags, L("ARKTL.IE.CopySuffix"));
    await Store.replaceAll(next);
    const count = items.filter(i => i.resolution !== "skip").length;
    this.#pending = null;
    ui.notifications.info(L("ARKTL.IE.Imported", { count }));
    this.render();
  }

  /** Lê direto a configuração do módulo Timeline Builder, se ele estiver ativo neste mundo. */
  static #onFromTimelineBuilder() {
    try {
      const timelines = game.settings.get("timeline-builder", "data") ?? [];
      const tags = game.settings.get("timeline-builder", "tags") ?? [];
      this.#load({ moduleId: "timeline-builder", timelines, tags });
    } catch (err) {
      console.error(`${MODULE_ID} | Não foi possível ler os dados do Timeline Builder`, err);
      ui.notifications.error(L("ARKTL.IE.TBError"));
    }
  }
}
