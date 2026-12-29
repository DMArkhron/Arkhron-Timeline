/**
 * Arkhron - Timeline | Constantes
 */
export const MODULE_ID = "arkhron-timeline";
export const SOCKET_NAME = `module.${MODULE_ID}`;

/** Versão do formato dos dados salvos (para migrações futuras). */
export const DATA_VERSION = 1;

export const SETTINGS = Object.freeze({
  DATA: "data",
  VIEWER_SCROLL: "viewerScroll",
  LAST_TIMELINE: "lastTimeline",
  JOURNAL_BUTTONS: "journalButtons",
  CONTROL_BUTTON: "controlButton",
  NEWEST_FIRST: "newestFirst",
  LANGUAGE: "language",
  VIEWER_PREFS: "viewerPrefs"
});

/** Níveis de zoom do visualizador. */
export const ZOOM_LEVELS = [0.3, 0.4, 0.5, 0.65, 0.8, 1, 1.15];

export const TEMPLATES = Object.freeze({
  MANAGER: `modules/${MODULE_ID}/templates/manager.hbs`,
  EVENT_EDITOR: `modules/${MODULE_ID}/templates/event-editor.hbs`,
  TIMELINE_CONFIG: `modules/${MODULE_ID}/templates/timeline-config.hbs`,
  TAG_MANAGER: `modules/${MODULE_ID}/templates/tag-manager.hbs`,
  ERA_MANAGER: `modules/${MODULE_ID}/templates/era-manager.hbs`,
  VIEWER: `modules/${MODULE_ID}/templates/viewer.hbs`,
  IMPORT_EXPORT: `modules/${MODULE_ID}/templates/import-export.hbs`,
  COMPAT: `modules/${MODULE_ID}/templates/compat-report.hbs`,
  CHAT_CARD: `modules/${MODULE_ID}/templates/chat-card.hbs`
});

export const MYSTERY_IMG = `modules/${MODULE_ID}/assets/mystery.svg`;

/** Largura (px) de cada "slot" de evento no visualizador. As eras dependem deste valor. */
export const SLOT_WIDTH = 240;
export const MAX_ERA_LANES = 3;

export const LINE_STYLES = ["solid", "dashed", "dotted", "double"];
export const DOT_SHAPES = ["circle", "diamond", "square", "hexagon"];
export const EFFECTS = ["none", "glow", "pulse", "float", "shake"];
export const SORT_MODES = ["manual", "chronological"];

export const DEFAULT_COLOR = "#c9a227";

export const PALETTE = [
  "#c9a227", "#e05a47", "#e8923a", "#d8c84a", "#7cbf4f", "#3fae8f",
  "#3fa3c9", "#4a6fd6", "#8a5cd6", "#c95ab8", "#9a9a9a", "#ffffff"
];

/** Ícones disponíveis para etiquetas e eventos (Font Awesome 6, presente no Foundry V13 e V14). */
export const ICONS = [
  "fa-solid fa-volcano", "fa-solid fa-skull", "fa-solid fa-skull-crossbones", "fa-solid fa-khanda",
  "fa-solid fa-shield-halved", "fa-solid fa-chess-rook", "fa-solid fa-landmark", "fa-solid fa-crown",
  "fa-solid fa-gavel", "fa-solid fa-scale-balanced", "fa-solid fa-handshake", "fa-solid fa-scroll",
  "fa-solid fa-book-open", "fa-solid fa-book-skull", "fa-solid fa-feather-pointed", "fa-solid fa-compass",
  "fa-solid fa-map", "fa-solid fa-mountain", "fa-solid fa-tree", "fa-solid fa-leaf", "fa-solid fa-water",
  "fa-solid fa-fire", "fa-solid fa-snowflake", "fa-solid fa-bolt", "fa-solid fa-wind", "fa-solid fa-sun",
  "fa-solid fa-moon", "fa-solid fa-star", "fa-solid fa-meteor", "fa-solid fa-wand-magic-sparkles",
  "fa-solid fa-hat-wizard", "fa-solid fa-flask", "fa-solid fa-dragon", "fa-solid fa-ghost",
  "fa-solid fa-spider", "fa-solid fa-biohazard", "fa-solid fa-virus", "fa-solid fa-place-of-worship",
  "fa-solid fa-ankh", "fa-solid fa-dove", "fa-solid fa-baby", "fa-solid fa-heart", "fa-solid fa-heart-crack",
  "fa-solid fa-ring", "fa-solid fa-users", "fa-solid fa-person-walking", "fa-solid fa-horse",
  "fa-solid fa-ship", "fa-solid fa-anchor", "fa-solid fa-coins", "fa-solid fa-gem", "fa-solid fa-key",
  "fa-solid fa-lock", "fa-solid fa-dungeon", "fa-solid fa-campground", "fa-solid fa-city",
  "fa-solid fa-hammer", "fa-solid fa-bomb", "fa-solid fa-explosion", "fa-solid fa-flag",
  "fa-solid fa-trophy", "fa-solid fa-dice-d20", "fa-solid fa-hourglass-half", "fa-solid fa-eye",
  "fa-solid fa-question", "fa-solid fa-circle-exclamation"
];

/** Etiquetas criadas na primeira vez que o módulo roda num mundo. `labelKey` é traduzido na criação. */
export const DEFAULT_TAGS = [
  { labelKey: "ARKTL.DefaultTags.Catastrophe", color: "#e05a47", icon: "fa-solid fa-volcano" },
  { labelKey: "ARKTL.DefaultTags.War", color: "#b33a3a", icon: "fa-solid fa-khanda" },
  { labelKey: "ARKTL.DefaultTags.Politics", color: "#4a6fd6", icon: "fa-solid fa-landmark" },
  { labelKey: "ARKTL.DefaultTags.Discovery", color: "#3fae8f", icon: "fa-solid fa-compass" },
  { labelKey: "ARKTL.DefaultTags.Magic", color: "#8a5cd6", icon: "fa-solid fa-wand-magic-sparkles" },
  { labelKey: "ARKTL.DefaultTags.Religion", color: "#d8c84a", icon: "fa-solid fa-place-of-worship" },
  { labelKey: "ARKTL.DefaultTags.Birth", color: "#7cbf4f", icon: "fa-solid fa-baby" },
  { labelKey: "ARKTL.DefaultTags.Death", color: "#9a9a9a", icon: "fa-solid fa-skull" },
  { labelKey: "ARKTL.DefaultTags.Session", color: "#c9a227", icon: "fa-solid fa-dice-d20" }
];
