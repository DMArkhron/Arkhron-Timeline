/**
 * Arkhron - Timeline | Classe base das janelas
 */

import { MODULE_ID } from "../constants.js";
import { Compat } from "../compat.js";

export const DATA_HOOK = `${MODULE_ID}.dataChanged`;

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

export class ArkhronApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: ["arkhron-timeline"],
    window: { icon: "fa-solid fa-timeline", resizable: true }
  };

  /** Re-renderizar quando os dados mudarem? Janelas que só exibem dados usam true. */
  static LIVE = true;

  #hookId = null;

  _onFirstRender(context, options) {
    super._onFirstRender?.(context, options);
    if (this.constructor.LIVE) {
      this.#hookId = Hooks.on(DATA_HOOK, () => { if (this.rendered) this.render(); });
    }
  }

  _onClose(options) {
    if (this.#hookId !== null) Hooks.off(DATA_HOOK, this.#hookId);
    this.#hookId = null;
    super._onClose?.(options);
  }

  /** Documento da janela (suporta janelas destacadas da V14). */
  get doc() { return Compat.docOf(this.element); }

  $(selector) { return this.element?.querySelector(selector) ?? null; }
  $$(selector) { return [...(this.element?.querySelectorAll(selector) ?? [])]; }

  static L(key, data) {
    return data ? game.i18n.format(key, data) : game.i18n.localize(key);
  }

  static async confirm(titleKey, contentKey, data) {
    const esc = foundry.utils.escapeHTML ?? (v => Handlebars.escapeExpression(v));
    if (data) data = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? esc(v) : v]));
    return DialogV2.confirm({
      classes: ["arkhron-timeline", "arktl-dialog"],
      window: { title: ArkhronApp.L(titleKey) },
      content: `<p>${ArkhronApp.L(contentKey, data)}</p>`,
      rejectClose: false,
      modal: true
    });
  }

  /** Pede um texto curto. Retorna a string ou null. */
  static async askText(titleKey, labelKey, value = "") {
    const esc = foundry.utils.escapeHTML ?? (s => Handlebars.escapeExpression(s));
    const result = await DialogV2.prompt({
      classes: ["arkhron-timeline", "arktl-dialog"],
      window: { title: ArkhronApp.L(titleKey) },
      content: `<div class="form-group"><label>${ArkhronApp.L(labelKey)}</label>
        <input type="text" name="value" value="${esc(value)}" maxlength="120" autofocus></div>`,
      ok: {
        label: ArkhronApp.L("ARKTL.Common.Confirm"),
        callback: (event, button) => button.form.elements.value.value
      },
      rejectClose: false,
      modal: true
    });
    if (typeof result !== "string") return null;
    return result.trim() || null;
  }

  /** Abre o seletor de arquivos do Foundry e resolve com o caminho escolhido. */
  static pickFile(current = "", type = "imagevideo") {
    const FP = Compat.FilePicker;
    return new Promise(resolve => {
      const fp = new FP({ type, current, callback: path => resolve(path) });
      fp.render({ force: true });
    });
  }
}
