/**
 * Arkhron - Timeline | Camada de compatibilidade V13 / V14
 *
 * Todo acesso a APIs do Foundry que mudaram de lugar, de nome ou de formato entre as gerações
 * 13 e 14 passa por aqui. Ao ativar o módulo (hook "init"), `Compat.detect()` lê a versão do
 * Foundry e guarda um perfil. O resto do código nunca testa versão por conta própria: pede ao
 * Compat a classe, função ou formato certo.
 *
 * Faixa suportada: 13.341 (primeira V13 estável) até 14.371 (última V14 publicada).
 */

import { MODULE_ID } from "./constants.js";

const MIN_GENERATION = 13;
const MAX_TESTED = "14.371";

const state = {
  detected: false,
  generation: 0,
  build: "",
  version: "",
  profile: "unknown",
  warnings: [],
  checks: []
};

/** Lê com segurança um caminho tipo "foundry.applications.apps.FilePicker". */
function resolvePath(path) {
  return path.split(".").reduce((obj, key) => (obj == null ? undefined : obj[key]), globalThis);
}

/** Primeiro valor definido dentre vários caminhos. Retorna { value, path }. */
function firstAvailable(...paths) {
  for (const path of paths) {
    const value = resolvePath(path);
    if (value !== undefined && value !== null) return { value, path };
  }
  return { value: undefined, path: null };
}

export const Compat = {
  get generation() { return state.generation; },
  get version() { return state.version; },
  get profile() { return state.profile; },
  get isV14() { return state.generation >= 14; },
  get isV13() { return state.generation === 13; },
  get supported() { return state.generation >= MIN_GENERATION; },
  get warnings() { return [...state.warnings]; },
  get checks() { return state.checks.map(c => ({ ...c })); },

  /** Detecta a versão do Foundry e monta o perfil de APIs. Chamar no hook "init". */
  detect() {
    if (state.detected) return state;
    state.detected = true;

    const release = globalThis.game?.release;
    state.generation = Number(release?.generation ?? String(game?.version ?? "0").split(".")[0]) || 0;
    state.build = String(release?.build ?? "");
    state.version = String(game?.version ?? release?.version ?? `${state.generation}.${state.build}`);
    state.profile = state.generation >= 14 ? "v14" : state.generation === 13 ? "v13" : "unsupported";

    if (state.generation < MIN_GENERATION) {
      state.warnings.push(`Foundry ${state.version} é anterior à V13; o módulo não vai iniciar.`);
    } else if (foundry.utils.isNewerVersion(state.version, MAX_TESTED) && state.generation >= 14) {
      state.warnings.push(`Foundry ${state.version} é mais novo que a última versão testada (${MAX_TESTED}).`);
    }

    // Registro de onde cada API foi encontrada, para o relatório de compatibilidade.
    const probe = (label, ...paths) => {
      const { path } = firstAvailable(...paths);
      state.checks.push({ label, path: path ?? "—", ok: !!path });
      if (!path) state.warnings.push(`API não encontrada: ${label}`);
    };
    probe("ApplicationV2", "foundry.applications.api.ApplicationV2");
    probe("HandlebarsApplicationMixin", "foundry.applications.api.HandlebarsApplicationMixin");
    probe("DialogV2", "foundry.applications.api.DialogV2");
    probe("FilePicker", "foundry.applications.apps.FilePicker.implementation", "foundry.applications.apps.FilePicker", "FilePicker");
    probe("TextEditor", "foundry.applications.ux.TextEditor.implementation", "foundry.applications.ux.TextEditor", "TextEditor");
    probe("ImagePopout", "foundry.applications.apps.ImagePopout", "ImagePopout");
    probe("loadTemplates", "foundry.applications.handlebars.loadTemplates", "loadTemplates");
    probe("renderTemplate", "foundry.applications.handlebars.renderTemplate", "renderTemplate");

    console.log(`${MODULE_ID} | Foundry ${state.version} detectado, perfil de compatibilidade "${state.profile}".`);
    for (const w of state.warnings) console.warn(`${MODULE_ID} | ${w}`);
    return state;
  },

  // ── Classes de aplicação ────────────────────────────────────────────────

  get ApplicationV2() { return foundry.applications.api.ApplicationV2; },
  get HandlebarsApplicationMixin() { return foundry.applications.api.HandlebarsApplicationMixin; },
  get DialogV2() { return foundry.applications.api.DialogV2; },

  get FilePicker() {
    return firstAvailable("foundry.applications.apps.FilePicker.implementation",
      "foundry.applications.apps.FilePicker", "FilePicker").value;
  },

  get TextEditor() {
    return firstAvailable("foundry.applications.ux.TextEditor.implementation",
      "foundry.applications.ux.TextEditor", "TextEditor").value;
  },

  // ── Templates ───────────────────────────────────────────────────────────

  loadTemplates(paths) {
    const fn = firstAvailable("foundry.applications.handlebars.loadTemplates", "loadTemplates").value;
    return fn ? fn(paths) : Promise.resolve();
  },

  renderTemplate(path, data) {
    const fn = firstAvailable("foundry.applications.handlebars.renderTemplate", "renderTemplate").value;
    return fn(path, data);
  },

  // ── Texto ───────────────────────────────────────────────────────────────

  /** Enriquecimento de HTML (links @UUID, rolagens inline etc.). */
  async enrichHTML(html, options = {}) {
    const TE = this.TextEditor;
    if (!html) return "";
    try {
      return await TE.enrichHTML(html, { secrets: game.user.isGM, ...options });
    } catch (err) {
      console.warn(`${MODULE_ID} | enrichHTML falhou, usando texto puro.`, err);
      return html;
    }
  },

  /** Lê dados de arrastar-e-soltar do Foundry (Documentos arrastados da barra lateral). */
  getDragEventData(event) {
    const TE = this.TextEditor;
    try {
      if (TE?.getDragEventData) return TE.getDragEventData(event);
    } catch { /* cai no parse manual */ }
    try {
      return JSON.parse(event.dataTransfer?.getData("text/plain") || "{}");
    } catch {
      return {};
    }
  },

  // ── Utilitários com nome diferente entre gerações ──────────────────────

  /** V14 renomeou foundry.utils.objectsEqual para foundry.utils.equals. */
  equals(a, b) {
    const fn = foundry.utils.equals ?? foundry.utils.objectsEqual;
    return fn ? fn(a, b) : JSON.stringify(a) === JSON.stringify(b);
  },

  // ── Janelas destacáveis (pop-out, novidade da V14) ──────────────────────

  /**
   * Na V14 uma ApplicationV2 pode ser destacada para outra janela do navegador. Por isso
   * nunca usamos `document`/`window` globais para elementos de uma aplicação: usamos o
   * documento a que o elemento pertence.
   */
  docOf(element) {
    return element?.ownerDocument ?? document;
  },

  winOf(element) {
    return this.docOf(element).defaultView ?? window;
  },

  // ── Controles de cena ───────────────────────────────────────────────────

  /**
   * Adiciona um botão (tool) a um grupo de controles de cena.
   * V13: `controls` é um objeto { [name]: SceneControl } e `tools` é um objeto.
   * V14: mesmo formato, mas SceneControlTool ganhou `interaction`, `control` e `creation`.
   * Também aceitamos o formato antigo em array, por segurança.
   */
  addSceneTool(controls, controlName, tool) {
    let group = null;
    if (Array.isArray(controls)) group = controls.find(c => c.name === controlName);
    else group = controls?.[controlName] ?? Object.values(controls ?? {}).find(c => c?.name === controlName);
    if (!group) return false;

    const data = {
      name: tool.name,
      title: tool.title,
      icon: tool.icon,
      order: tool.order ?? Object.keys(group.tools ?? {}).length + 1,
      button: true,
      visible: tool.visible ?? true,
      onChange: (event, active) => tool.onClick?.(event, active)
    };
    if (this.isV14) Object.assign(data, { interaction: false, control: false, creation: false });

    if (Array.isArray(group.tools)) {
      data.onClick = () => tool.onClick?.();
      group.tools.push(data);
    } else {
      group.tools ??= {};
      group.tools[tool.name] = data;
    }
    return true;
  },

  // ── Barra lateral ───────────────────────────────────────────────────────

  /** Hooks de render podem entregar HTMLElement (AppV2) ou jQuery (AppV1). */
  toElement(html) {
    if (html instanceof HTMLElement) return html;
    if (html?.[0] instanceof HTMLElement) return html[0];
    return null;
  },

  // ── Imagens e documentos ────────────────────────────────────────────────

  showImage(src, title) {
    const Popout = firstAvailable("foundry.applications.apps.ImagePopout", "ImagePopout").value;
    if (!Popout || !src) return;
    try {
      new Popout({ src, window: { title: title || "" } }).render({ force: true });
    } catch {
      new Popout(src, { title }).render(true); // assinatura legada
    }
  },

  /** Abre um Documento (Diário ou Página de Diário) respeitando permissões. */
  async openDocument(uuid) {
    if (!uuid) return;
    let doc = null;
    try { doc = await fromUuid(uuid); } catch { doc = null; }
    if (!doc) return ui.notifications.warn(game.i18n.localize("ARKTL.Warn.LinkMissing"));

    const level = CONST.DOCUMENT_OWNERSHIP_LEVELS.LIMITED;
    const canView = game.user.isGM || doc.testUserPermission?.(game.user, level) || doc.parent?.testUserPermission?.(game.user, level);
    if (!canView) return ui.notifications.warn(game.i18n.localize("ARKTL.Warn.LinkNoPermission"));

    if (doc.documentName === "JournalEntryPage") {
      return doc.parent.sheet.render({ force: true, pageId: doc.id });
    }
    return doc.sheet?.render({ force: true });
  },

  // ── Tempo do mundo ──────────────────────────────────────────────────────

  /** O calendário do mundo existe a partir da V13 (game.time.calendar). */
  get hasCalendar() {
    return !!game.time?.calendar;
  },

  /**
   * Data atual do mundo, em campos 1-indexados para o usuário.
   * TimeComponents: month e dayOfMonth são índices a partir de zero.
   */
  worldDate() {
    const time = game.time;
    if (!time) return null;
    const worldTime = Number(time.worldTime) || 0;
    let c = null;
    try { c = time.components ?? time.calendar?.timeToComponents?.(worldTime); } catch { c = null; }
    if (!c) return null;

    let label = "";
    try { label = time.calendar?.format?.(worldTime) ?? ""; } catch { label = ""; }
    let monthName = "";
    try {
      const month = time.calendar?.months?.values?.[c.month];
      monthName = month ? game.i18n.localize(month.name ?? "") : "";
    } catch { monthName = ""; }

    return {
      worldTime,
      year: Number(c.year) || 0,
      month: (Number(c.month) || 0) + 1,
      day: (Number(c.dayOfMonth) || 0) + 1,
      hour: Number(c.hour) || 0,
      minute: Number(c.minute) || 0,
      monthName,
      label
    };
  },

  // ── Chat ────────────────────────────────────────────────────────────────

  /** V14 trocou "roll mode" por modos de visibilidade; aqui só publicamos mensagens públicas. */
  async postChat(content) {
    return ChatMessage.implementation.create({
      content,
      speaker: ChatMessage.implementation.getSpeaker({ user: game.user })
    });
  }
};
