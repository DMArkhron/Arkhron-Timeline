/**
 * Arkhron - Timeline | Ponto de entrada
 *
 * Linhas do tempo de campanha e de mundo para Foundry VTT V13 e V14.
 */

import { MODULE_ID, SETTINGS, SOCKET_NAME, TEMPLATES } from "./constants.js";
import { Compat } from "./compat.js";
import { Store } from "./store.js";
import { canUserSee, makeEvent } from "./logic.js";
import { DATA_HOOK } from "./apps/base.js";
import { CalendariaBridge } from "./calendaria.js";
import { applyModuleLanguage, languageReady, registerLanguageSetting } from "./i18n.js";

let managerApp = null;
let viewerApp = null;
let apps = null;

/** As janelas são carregadas sob demanda, depois que o Compat já detectou a versão. */
async function loadApps() {
  if (apps) return apps;
  const [m, v, t, ie, c] = await Promise.all([
    import("./apps/manager.js"),
    import("./apps/viewer.js"),
    import("./apps/tag-manager.js"),
    import("./apps/import-export.js"),
    import("./apps/compat-report.js")
  ]);
  apps = {
    TimelineManager: m.TimelineManager,
    TimelineViewer: v.TimelineViewer,
    TagManager: t.TagManager,
    ImportExport: ie.ImportExport,
    CompatReport: c.CompatReport
  };
  return apps;
}

// ── API pública ───────────────────────────────────────────────────────────

const API = {
  compat: Compat,
  store: Store,

  /** Abre o gerenciador (só Mestre). */
  async manage(timelineId) {
    if (!game.user.isGM) {
      ui.notifications.warn(game.i18n.localize("ARKTL.Warn.GMOnly"));
      return null;
    }
    const { TimelineManager } = await loadApps();
    managerApp ??= new TimelineManager();
    if (timelineId) await managerApp.select(timelineId);
    await managerApp.render({ force: true });
    return managerApp;
  },

  /** Abre o visualizador, opcionalmente numa linha do tempo específica. */
  async open(timelineId) {
    const { TimelineViewer } = await loadApps();
    viewerApp ??= new TimelineViewer();
    if (timelineId) viewerApp.selectTimeline(timelineId);
    await viewerApp.render({ force: true });
    return viewerApp;
  },

  /** Mostra a linha do tempo na tela de todos os jogadores conectados que podem vê-la. */
  broadcast(timelineId) {
    if (!game.user.isGM) return;
    const tl = Store.timeline(timelineId);
    if (!tl) return;
    game.socket.emit(SOCKET_NAME, { action: "open", timelineId });
    const viewers = game.users.filter(u => u.active && !u.isGM && canUserSee(tl, u.id, false)).length;
    ui.notifications.info(game.i18n.format("ARKTL.Manager.BroadcastDone", { name: tl.name, count: viewers }));
  },

  /**
   * Adiciona um evento por macro. Ex.:
   * game.modules.get("arkhron-timeline").api.addEvent("ID", { title: "Queda de Arkhron", dateText: "Ano 1023", tags: ["Catástrofe"] })
   * `tags` aceita nomes ou ids de etiquetas. `useWorldTime: true` usa a data atual do mundo.
   */
  async addEvent(timelineId, data = {}) {
    if (!game.user.isGM) return null;
    const tags = Store.tags();
    const tagIds = (data.tags ?? data.tagIds ?? []).map(v => tags.find(t => t.id === v || t.label.toLowerCase() === String(v).toLowerCase())?.id).filter(Boolean);
    let extra = {};
    if (data.useWorldTime) {
      const wd = Compat.worldDate();
      if (wd) extra = { year: wd.year, month: wd.month, day: wd.day, hour: wd.hour, minute: wd.minute, worldTime: wd.worldTime, dateText: data.dateText ?? wd.label };
    }
    return Store.saveEvent(timelineId, makeEvent({ ...data, ...extra, tagIds, id: undefined }));
  },

  /** Envia os eventos datados de uma linha do tempo para o Calendaria (cria ou atualiza notas). */
  toCalendaria(timelineId) {
    if (!game.user.isGM) return null;
    return CalendariaBridge.exportTimeline(timelineId);
  },

  /** Lista as linhas do tempo (id e nome) que o usuário atual pode ver. */
  list() {
    return Store.timelines().filter(t => canUserSee(t, game.user.id, game.user.isGM)).map(t => ({ id: t.id, name: t.name }));
  }
};

// ── Inicialização ─────────────────────────────────────────────────────────

Hooks.once("init", () => {
  Compat.detect();
  if (!Compat.supported) return;

  game.settings.register(MODULE_ID, SETTINGS.DATA, {
    name: "Arkhron Timeline Data",
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: () => Hooks.callAll(DATA_HOOK)
  });

  registerLanguageSetting();

  game.settings.register(MODULE_ID, SETTINGS.VIEWER_PREFS, {
    scope: "client", config: false, type: Object, default: { zoom: 1, spacing: "uniform" }
  });

  game.settings.register(MODULE_ID, SETTINGS.VIEWER_SCROLL, {
    scope: "client", config: false, type: Object, default: {}
  });

  game.settings.register(MODULE_ID, SETTINGS.LAST_TIMELINE, {
    scope: "client", config: false, type: String, default: ""
  });

  game.settings.register(MODULE_ID, SETTINGS.NEWEST_FIRST, {
    name: "ARKTL.Settings.NewestFirst.Name",
    hint: "ARKTL.Settings.NewestFirst.Hint",
    scope: "client", config: true, type: Boolean, default: false,
    onChange: () => Hooks.callAll(DATA_HOOK)
  });

  game.settings.register(MODULE_ID, SETTINGS.JOURNAL_BUTTONS, {
    name: "ARKTL.Settings.JournalButtons.Name",
    hint: "ARKTL.Settings.JournalButtons.Hint",
    scope: "client", config: true, type: Boolean, default: true,
    onChange: () => ui.journal?.render()
  });

  game.settings.register(MODULE_ID, SETTINGS.CONTROL_BUTTON, {
    name: "ARKTL.Settings.ControlButton.Name",
    hint: "ARKTL.Settings.ControlButton.Hint",
    scope: "client", config: true, type: Boolean, default: true,
    requiresReload: true
  });

  // Menus em "Configurar definições". Classes carregadas sob demanda via proxies leves.
  const menu = (key, icon, restricted, factory) => game.settings.registerMenu(MODULE_ID, key, {
    name: `ARKTL.Settings.${key}.Name`,
    label: `ARKTL.Settings.${key}.Label`,
    hint: `ARKTL.Settings.${key}.Hint`,
    icon,
    restricted,
    type: factory
  });
  menu("MenuTags", "fa-solid fa-tags", true, MenuLauncher.for("TagManager"));
  menu("MenuImportExport", "fa-solid fa-file-import", true, MenuLauncher.for("ImportExport"));
  menu("MenuCompat", "fa-solid fa-stethoscope", true, MenuLauncher.for("CompatReport"));

  Compat.loadTemplates(Object.values(TEMPLATES));
  registerHandlebarsHelpers();
});

// O idioma escolhido nas configurações do módulo vale mesmo com o Foundry em outro idioma.
Hooks.once("i18nInit", () => {
  if (Compat.supported) applyModuleLanguage();
});

Hooks.once("ready", async () => {
  if (!Compat.supported) {
    if (game.user.isGM) ui.notifications.error(game.i18n.localize("ARKTL.Warn.Unsupported"));
    return;
  }
  const mod = game.modules.get(MODULE_ID);
  if (mod) mod.api = API;
  globalThis.ArkhronTimeline = API;

  await languageReady();
  await Store.seedDefaults();

  game.socket.on(SOCKET_NAME, async (msg) => {
    if (msg?.action !== "open" || game.user.isGM) return;
    const tl = Store.timeline(msg.timelineId);
    if (tl && canUserSee(tl, game.user.id, false)) API.open(tl.id);
  });

  if (game.user.isGM && Compat.warnings.length) {
    console.warn(`${MODULE_ID} | Avisos de compatibilidade:`, Compat.warnings);
  }
});

// ── Botões na interface ───────────────────────────────────────────────────

Hooks.on("getSceneControlButtons", (controls) => {
  if (!Compat.supported || !game.settings.get(MODULE_ID, SETTINGS.CONTROL_BUTTON)) return;
  Compat.addSceneTool(controls, "notes", {
    name: "arkhronTimeline",
    title: "ARKTL.Controls.Timeline",
    icon: "fa-solid fa-timeline",
    order: 99,
    onClick: () => (game.user.isGM ? API.manage() : API.open())
  });
});

Hooks.on("renderJournalDirectory", (app, html) => {
  if (!Compat.supported || !game.settings.get(MODULE_ID, SETTINGS.JOURNAL_BUTTONS)) return;
  const root = Compat.toElement(html);
  if (!root || root.querySelector(".arktl-dir-buttons")) return;
  const target = root.querySelector(".header-actions") ?? root.querySelector(".directory-header") ?? root;

  const wrap = document.createElement("div");
  wrap.className = "arktl-dir-buttons";
  const button = (icon, labelKey, fn) => {
    const b = document.createElement("button");
    b.type = "button";
    b.innerHTML = `<i class="${icon}"></i> <span>${game.i18n.localize(labelKey)}</span>`;
    b.addEventListener("click", ev => { ev.preventDefault(); fn(); });
    return b;
  };
  if (game.user.isGM) wrap.append(button("fa-solid fa-gear", "ARKTL.Controls.Manage", () => API.manage()));
  wrap.append(button("fa-solid fa-timeline", "ARKTL.Controls.Open", () => API.open()));
  target.append(wrap);
});

// ── Helpers de Handlebars (prefixados para não colidir com outros módulos) ──

function registerHandlebarsHelpers() {
  Handlebars.registerHelper("arktlEq", (a, b) => a === b);
  Handlebars.registerHelper("arktlJoin", (list, sep) => (Array.isArray(list) ? list.join(typeof sep === "string" ? sep : ",") : ""));
  Handlebars.registerHelper("arktlConcat", (...args) => args.slice(0, -1).join(""));
  Handlebars.registerHelper("arktlOr", (...args) => args.slice(0, -1).some(Boolean));
  Handlebars.registerHelper("arktlLower", (s) => String(s ?? "").toLowerCase());
}

/**
 * registerMenu exige uma classe de aplicação. Este "lançador" é uma ApplicationV2 mínima
 * que, ao ser renderizada, abre a janela real (carregada sob demanda) e se fecha.
 */
const MenuLauncher = {
  for(name) {
    const { ApplicationV2 } = foundry.applications.api;
    return class extends ApplicationV2 {
      async render() {
        const loaded = await loadApps();
        new loaded[name]().render({ force: true });
        return this;
      }
    };
  }
};
