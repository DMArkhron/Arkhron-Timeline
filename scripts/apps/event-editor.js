/**
 * Arkhron - Timeline | Editor de evento
 */

import { EFFECTS, ICONS, PALETTE, TEMPLATES } from "../constants.js";
import { Compat } from "../compat.js";
import { Store } from "../store.js";
import { makeEvent, parseDateText } from "../logic.js";
import { isVideo } from "../view.js";
import { ArkhronApp } from "./base.js";

const L = ArkhronApp.L;

export class EventEditor extends ArkhronApp {
  static LIVE = false;

  constructor({ timelineId, eventId = null, afterId = null, ...options } = {}) {
    super({ ...options, id: `arktl-event-${eventId ?? foundry.utils.randomID()}` });
    this.timelineId = timelineId;
    this.eventId = eventId;
    this.afterId = afterId;
    /** Rascunho com o estado que não vem direto do formulário. */
    this.draft = null;
  }

  static DEFAULT_OPTIONS = {
    classes: ["arktl-editor"],
    tag: "form",
    window: { icon: "fa-solid fa-pen-to-square", resizable: true },
    position: { width: 640, height: 760 },
    form: { handler: EventEditor.#onSubmit, closeOnSubmit: true, submitOnChange: false },
    actions: {
      pickImage: EventEditor.#onPickImage,
      clearImage: EventEditor.#onClearImage,
      toggleTag: EventEditor.#onToggleTag,
      pickIcon: EventEditor.#onPickIcon,
      pickColor: EventEditor.#onPickColor,
      useWorldTime: EventEditor.#onUseWorldTime,
      parseDate: EventEditor.#onParseDate,
      clearLink: EventEditor.#onClearLink,
      openLink: EventEditor.#onOpenLink,
      cancel: function () { this.close(); }
    }
  };

  static PARTS = { form: { template: TEMPLATES.EVENT_EDITOR, scrollable: [".arktl-editor-body"] } };

  get title() {
    return this.eventId ? L("ARKTL.Editor.TitleEdit") : L("ARKTL.Editor.TitleNew");
  }

  #loadDraft() {
    if (this.draft) return this.draft;
    const tl = Store.timeline(this.timelineId);
    const existing = tl?.events.find(e => e.id === this.eventId);
    this.draft = existing ? foundry.utils.deepClone(existing) : makeEvent({ title: "" });
    if (!existing) this.draft.title = "";
    return this.draft;
  }

  async _prepareContext(options) {
    const ev = this.#loadDraft();
    const tags = Store.tags();
    let linkName = "";
    if (ev.link) {
      try { linkName = (await fromUuid(ev.link))?.name ?? ""; } catch { linkName = ""; }
    }
    return {
      ev,
      tags: tags.map(t => ({ ...t, active: ev.tagIds.includes(t.id) })),
      icons: ICONS.map(icon => ({ icon, active: icon === ev.icon })),
      palette: PALETTE.map(c => ({ color: c, active: c.toLowerCase() === (ev.color || "").toLowerCase() })),
      effects: EFFECTS.map(value => ({ value, label: L(`ARKTL.Effect.${value}`), selected: value === ev.effect })),
      hasCalendar: Compat.hasCalendar,
      imgIsVideo: isVideo(ev.img),
      linkName,
      linkMissing: !!ev.link && !linkName,
      focusStyle: `left: ${ev.imgFocus.x}%; top: ${ev.imgFocus.y}%;`,
      imgStyle: `object-position: ${ev.imgFocus.x}% ${ev.imgFocus.y}%;`
    };
  }

  /**
   * Campos numéricos de data lidos direto dos inputs: um campo vazio precisa virar null
   * (não 0), independentemente de como o FormDataExtended da versão converte números.
   */
  #rawDateFields(form) {
    const out = {};
    for (const key of ["year", "month", "day", "hour", "minute", "worldTime"]) {
      const el = form.elements?.namedItem?.(key);
      if (el) out[key] = el.value === "" ? null : el.value;
    }
    return out;
  }

  /** Copia o que já foi digitado para o rascunho antes de re-renderizar. */
  #syncDraftFromForm() {
    const form = this.element;
    if (!form || !this.draft) return;
    const FDE = foundry.applications.ux?.FormDataExtended ?? globalThis.FormDataExtended;
    const obj = { ...foundry.utils.expandObject(new FDE(form).object), ...this.#rawDateFields(form) };
    Object.assign(this.draft, makeEvent({ ...this.draft, ...obj, id: this.draft.id, sort: this.draft.sort,
      tagIds: this.draft.tagIds, icon: this.draft.icon, link: this.draft.link }));
  }

  rerender() {
    this.#syncDraftFromForm();
    return this.render();
  }

  _onRender(context, options) {
    super._onRender?.(context, options);

    // Ponto de foco da imagem: clique na pré-visualização.
    const preview = this.$(".arktl-focus-area");
    preview?.addEventListener("click", ev => {
      const box = preview.getBoundingClientRect();
      const x = Math.round(((ev.clientX - box.left) / box.width) * 100);
      const y = Math.round(((ev.clientY - box.top) / box.height) * 100);
      this.$("input[name='imgFocus.x']").value = x;
      this.$("input[name='imgFocus.y']").value = y;
      preview.querySelector(".arktl-focus-dot")?.setAttribute("style", `left:${x}%;top:${y}%`);
      preview.querySelector("img, video")?.setAttribute("style", `object-position:${x}% ${y}%`);
    });

    // Caminho de imagem digitado à mão.
    this.$("input[name=img]")?.addEventListener("change", () => this.rerender());

    // Cor personalizada.
    this.$("input[data-custom-color]")?.addEventListener("change", ev => {
      this.#syncDraftFromForm();
      this.draft.color = ev.currentTarget.value;
      this.render();
    });

    // Soltar um Diário, Ator etc. na descrição cria um link clicável no texto (@UUID[...]{nome}).
    // Se houver texto selecionado, ele vira o nome do link.
    const textarea = this.$("textarea[name=description]");
    if (textarea) {
      textarea.addEventListener("dragover", ev => { ev.preventDefault(); textarea.classList.add("arktl-over"); });
      textarea.addEventListener("dragleave", () => textarea.classList.remove("arktl-over"));
      textarea.addEventListener("drop", ev => {
        textarea.classList.remove("arktl-over");
        const data = Compat.getDragEventData(ev);
        if (!data?.uuid) return; // texto comum: deixa o navegador soltar normalmente
        ev.preventDefault();
        ev.stopPropagation();
        let name = "";
        try { name = fromUuidSync(data.uuid)?.name ?? ""; } catch { name = ""; }
        const start = textarea.selectionStart ?? textarea.value.length;
        const end = textarea.selectionEnd ?? start;
        const selected = textarea.value.slice(start, end).trim();
        const label = (selected || name || "?").replace(/[{}\[\]]/g, "");
        const link = `@UUID[${data.uuid}]{${label}}`;
        textarea.setRangeText(link, start, end, "end");
        textarea.focus();
      });
    }

    // Arrastar um Diário ou Página de Diário para vincular.
    const drop = this.$(".arktl-link-drop");
    if (drop) {
      drop.addEventListener("dragover", ev => { ev.preventDefault(); drop.classList.add("arktl-over"); });
      drop.addEventListener("dragleave", () => drop.classList.remove("arktl-over"));
      drop.addEventListener("drop", ev => {
        ev.preventDefault();
        drop.classList.remove("arktl-over");
        const data = Compat.getDragEventData(ev);
        const okTypes = ["JournalEntry", "JournalEntryPage", "Actor", "Item", "Scene", "RollTable"];
        if (!data?.uuid || !okTypes.includes(data.type)) {
          return ui.notifications.warn(L("ARKTL.Warn.DropJournal"));
        }
        this.#syncDraftFromForm();
        this.draft.link = data.uuid;
        this.render();
      });
    }
  }

  // ── Ações ─────────────────────────────────────────────────────────────

  static async #onPickImage() {
    this.#syncDraftFromForm();
    const path = await ArkhronApp.pickFile(this.draft.img);
    if (path === undefined || path === null) return;
    this.draft.img = path;
    this.render();
  }

  static #onClearImage() {
    this.#syncDraftFromForm();
    this.draft.img = "";
    this.render();
  }

  static #onToggleTag(event, target) {
    this.#syncDraftFromForm();
    const id = target.dataset.tagId;
    const set = new Set(this.draft.tagIds);
    if (set.has(id)) set.delete(id); else set.add(id);
    this.draft.tagIds = [...set];
    this.render();
  }

  static #onPickIcon(event, target) {
    this.#syncDraftFromForm();
    const icon = target.dataset.icon ?? "";
    this.draft.icon = this.draft.icon === icon ? "" : icon;
    this.render();
  }

  static #onPickColor(event, target) {
    this.#syncDraftFromForm();
    const c = target.dataset.color ?? "";
    this.draft.color = this.draft.color === c ? "" : c;
    this.render();
  }

  static #onUseWorldTime() {
    this.#syncDraftFromForm();
    const wd = Compat.worldDate();
    if (!wd) return ui.notifications.warn(L("ARKTL.Warn.NoCalendar"));
    Object.assign(this.draft, {
      year: wd.year, month: wd.month, day: wd.day, hour: wd.hour, minute: wd.minute,
      worldTime: wd.worldTime
    });
    if (!this.draft.dateText && wd.label) this.draft.dateText = wd.label;
    this.render();
  }

  static #onParseDate() {
    this.#syncDraftFromForm();
    const parsed = parseDateText(this.draft.dateText);
    if (!Object.keys(parsed).length) return ui.notifications.info(L("ARKTL.Editor.ParseFailed"));
    Object.assign(this.draft, { year: null, month: null, day: null, hour: null, minute: null }, parsed);
    this.render();
  }

  static #onClearLink() {
    this.#syncDraftFromForm();
    this.draft.link = "";
    this.render();
  }

  static #onOpenLink() {
    if (this.draft?.link) Compat.openDocument(this.draft.link);
  }

  static async #onSubmit(event, form, formData) {
    const obj = { ...foundry.utils.expandObject(formData.object), ...this.#rawDateFields(form) };
    const data = {
      ...this.draft,
      ...obj,
      id: this.eventId ?? undefined,
      tagIds: this.draft.tagIds,
      icon: this.draft.icon,
      link: this.draft.link
    };
    if (!String(data.title ?? "").trim()) data.title = L("ARKTL.Editor.Untitled");
    await Store.saveEvent(this.timelineId, data, { afterId: this.afterId });
  }
}
