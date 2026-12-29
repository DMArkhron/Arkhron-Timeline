/**
 * Arkhron - Timeline | Lógica pura
 *
 * Nada aqui toca em `game`, `ui` ou no DOM: todas as funções recebem o que precisam.
 * Assim o mesmo código serve ao gerenciador, ao visualizador, à importação e aos testes.
 */

import {
  DATA_VERSION, DEFAULT_COLOR, DOT_SHAPES, EFFECTS, LINE_STYLES, MAX_ERA_LANES, SORT_MODES
} from "./constants.js";

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const ID = /^[A-Za-z0-9_-]{1,64}$/;

// ── Utilidades ──────────────────────────────────────────────────────────────

export function uid() {
  const r = globalThis.foundry?.utils?.randomID;
  if (r) return r();
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
}

const str = (v, max = 10000) => (v == null ? "" : String(v)).slice(0, max);
const bool = (v) => v === true || v === "true" || v === "on";
const pick = (v, list, fallback) => (list.includes(v) ? v : fallback);
export const color = (v, fallback = "") => (HEX.test(String(v ?? "")) ? String(v) : fallback);

/** Inteiro ou null. Aceita negativos (anos antes de uma era). */
export function intOrNull(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function escapeHTML(s) {
  return str(s).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

// ── Construtores ────────────────────────────────────────────────────────────

export function emptyData() {
  return { version: DATA_VERSION, seeded: false, tags: [], timelines: [] };
}

export function makeTag(data = {}) {
  if (!data || typeof data !== "object") data = {};
  return {
    id: ID.test(data.id ?? "") ? data.id : uid(),
    label: str(data.label, 60).trim() || "Etiqueta",
    color: color(data.color, DEFAULT_COLOR),
    icon: str(data.icon, 80).trim()
  };
}

export function makeTimeline(data = {}) {
  if (!data || typeof data !== "object") data = {};
  const t = {
    id: ID.test(data.id ?? "") ? data.id : uid(),
    name: str(data.name, 120).trim() || "Nova linha do tempo",
    description: str(data.description, 4000),
    visible: bool(data.visible),
    permissions: {},
    color: color(data.color, DEFAULT_COLOR),
    lineStyle: pick(data.lineStyle, LINE_STYLES, "solid"),
    dotShape: pick(data.dotShape, DOT_SHAPES, "circle"),
    sortMode: pick(data.sortMode, SORT_MODES, "manual"),
    showEras: data.showEras === undefined ? true : bool(data.showEras),
    events: [],
    eras: []
  };
  if (data.permissions && typeof data.permissions === "object") {
    for (const [userId, v] of Object.entries(data.permissions)) {
      if (ID.test(userId) && typeof v === "boolean") t.permissions[userId] = v;
    }
  }
  const events = Array.isArray(data.events) ? data.events : [];
  const seen = new Set();
  events.filter(e => e && typeof e === "object").forEach((e, i) => {
    const ev = makeEvent({ ...e, sort: e?.sort ?? i });
    if (seen.has(ev.id)) ev.id = uid();
    seen.add(ev.id);
    t.events.push(ev);
  });
  t.events.sort((a, b) => a.sort - b.sort).forEach((e, i) => { e.sort = i; });
  t.eras = sanitizeEras(data.eras, seen);
  return t;
}

export function makeEvent(data = {}) {
  if (!data || typeof data !== "object") data = {};
  const m = data.mystery && typeof data.mystery === "object" ? data.mystery : {};
  const focus = data.imgFocus && typeof data.imgFocus === "object" ? data.imgFocus : {};
  return {
    id: ID.test(data.id ?? "") ? data.id : uid(),
    title: str(data.title, 200).trim() || "Novo evento",
    dateText: str(data.dateText, 120).trim(),
    year: intOrNull(data.year),
    month: intOrNull(data.month),
    day: intOrNull(data.day),
    hour: intOrNull(data.hour),
    minute: intOrNull(data.minute),
    worldTime: intOrNull(data.worldTime),
    description: str(data.description, 20000),
    img: str(data.img, 1000).trim(),
    imgFocus: {
      x: clamp(intOrNull(focus.x) ?? 50, 0, 100),
      y: clamp(intOrNull(focus.y) ?? 50, 0, 100)
    },
    tagIds: Array.isArray(data.tagIds) ? [...new Set(data.tagIds.filter(id => ID.test(id ?? "")))] : [],
    icon: str(data.icon, 80).trim(),
    color: color(data.color, ""),
    effect: pick(data.effect, EFFECTS, "none"),
    hidden: bool(data.hidden),
    mystery: {
      title: bool(m.title),
      text: bool(m.text),
      img: bool(m.img),
      date: bool(m.date)
    },
    link: str(data.link, 300).trim(),
    calendariaId: ID.test(data.calendariaId ?? "") ? data.calendariaId : "",
    sort: intOrNull(data.sort) ?? 0
  };
}

export function makeEra(data = {}) {
  if (!data || typeof data !== "object") data = {};
  return {
    id: ID.test(data.id ?? "") ? data.id : uid(),
    name: str(data.name, 60).trim() || "Era",
    color: color(data.color, ""),
    startId: str(data.startId, 64),
    endId: str(data.endId, 64)
  };
}

export function sanitizeEras(eras, eventIds) {
  const ids = eventIds instanceof Set ? eventIds : new Set(eventIds ?? []);
  const seen = new Set();
  const out = [];
  for (const raw of Array.isArray(eras) ? eras : []) {
    if (!raw) continue;
    const id = ID.test(raw.id ?? "") && !seen.has(raw.id) ? raw.id : uid();
    seen.add(id);
    out.push({
      id,
      name: str(raw.name, 60).trim() || "Era",
      color: color(raw.color, ""),
      startId: ids.has(raw.startId) ? raw.startId : "",
      endId: ids.has(raw.endId) ? raw.endId : ""
    });
  }
  return out;
}

/** Normaliza o objeto inteiro salvo na configuração do mundo (e migra versões antigas). */
export function normalizeData(raw) {
  if (!raw || typeof raw !== "object") return emptyData();
  const data = emptyData();
  data.seeded = !!raw.seeded || !!raw.tags?.length || !!raw.timelines?.length;
  const tagIds = new Set();
  for (const t of Array.isArray(raw.tags) ? raw.tags : []) {
    if (!t || typeof t !== "object") continue;
    const tag = makeTag(t);
    if (tagIds.has(tag.id)) continue;
    tagIds.add(tag.id);
    data.tags.push(tag);
  }
  const tlIds = new Set();
  for (const t of Array.isArray(raw.timelines) ? raw.timelines : []) {
    if (!t || typeof t !== "object") continue;
    const tl = makeTimeline(t);
    if (tlIds.has(tl.id)) tl.id = uid();
    tlIds.add(tl.id);
    data.timelines.push(tl);
  }
  return data;
}

// ── Datas ───────────────────────────────────────────────────────────────────

/**
 * Tenta extrair campos numéricos de um texto de data livre.
 * Aceita: "DD/MM/AAAA", "DD/MM/AAAA HH:MM", "MM/AAAA", "AAAA", "Ano 1023", "-250", "1023 DR".
 */
export function parseDateText(text) {
  const s = str(text).trim();
  if (!s) return {};
  let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](-?\d{1,6})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (m) {
    return { day: +m[1], month: +m[2], year: +m[3], hour: m[4] != null ? +m[4] : null, minute: m[5] != null ? +m[5] : null };
  }
  m = s.match(/^(\d{1,2})[/.-](-?\d{3,6})\b/);
  if (m) return { month: +m[1], year: +m[2] };
  m = s.match(/(?:^|\b(?:ano|year|a\.?\s?c\.?|d\.?\s?c\.?)\s*)(-?\d{1,6})\b/i);
  if (m) return { year: +m[1] };
  return {};
}

/** Chave de ordenação cronológica. Campos vazios contam como 0. */
export function chronoKey(e) {
  const parsed = e.year == null ? parseDateText(e.dateText) : {};
  const y = e.year ?? parsed.year;
  return [
    y == null ? Number.MAX_SAFE_INTEGER : y,
    e.month ?? parsed.month ?? 0,
    e.day ?? parsed.day ?? 0,
    e.hour ?? parsed.hour ?? 0,
    e.minute ?? parsed.minute ?? 0
  ];
}

export function compareChrono(a, b) {
  const ka = chronoKey(a);
  const kb = chronoKey(b);
  for (let i = 0; i < ka.length; i++) {
    if (ka[i] !== kb[i]) return ka[i] - kb[i];
  }
  return a.sort - b.sort;
}

/** Eventos na ordem em que devem aparecer. */
export function orderedEvents(timeline, { newestFirst = false } = {}) {
  const list = [...(timeline?.events ?? [])];
  if (timeline?.sortMode === "chronological") list.sort(compareChrono);
  else list.sort((a, b) => a.sort - b.sort);
  if (newestFirst) list.reverse();
  return list;
}

const pad = (n) => String(n).padStart(2, "0");

const fill = (tpl, data) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in data ? data[k] : m));

/**
 * Texto exibido para a data de um evento. O texto livre tem prioridade.
 * `formats` traz os modelos traduzidos ("{day} de {month} de {year}" etc.).
 */
export function formatEventDate(e, { monthNames = [], yearLabel = "", formats = {} } = {}) {
  if (e.dateText) return e.dateText;
  if (e.year == null) return "";
  const dmy = formats.dayMonthYear || "{day} {month} {year}";
  const my = formats.monthYear || "{month} {year}";
  let out = "";
  const mName = e.month != null ? monthNames[e.month - 1] : "";
  if (e.day != null && e.month != null) {
    out = mName ? fill(dmy, { day: e.day, month: mName, year: e.year }) : `${pad(e.day)}/${pad(e.month)}/${e.year}`;
  } else if (e.month != null) {
    out = mName ? fill(my, { month: mName, year: e.year }) : `${pad(e.month)}/${e.year}`;
  } else {
    out = yearLabel ? `${yearLabel} ${e.year}` : String(e.year);
  }
  if (e.hour != null) out += ` ${pad(e.hour)}:${pad(e.minute ?? 0)}`;
  return out;
}

// ── Espaçamento proporcional ao tempo ───────────────────────────────────────

/** Valor numérico aproximado do momento do evento (em "dias"), ou null sem ano. */
export function timeValue(e) {
  if (!e || e.isMysteryDate) return null;
  const [y, m, d, h, min] = chronoKey(e);
  if (y === Number.MAX_SAFE_INTEGER) return null;
  return y * 372 + Math.max(0, m - 1) * 31 + Math.max(0, d - 1) + h / 24 + min / 1440;
}

/**
 * Posições horizontais (px) dos eventos já na ordem de exibição.
 * - "uniform": todos à mesma distância (`slot`).
 * - "time": a distância cresce com o tempo decorrido, em escala logarítmica, para a
 *   linha não ficar gigantesca: intervalo mediano = 1 slot; intervalo zero = `minFactor`;
 *   no máximo `maxFactor`. Intervalos cortados viram uma "quebra" (marcador ≈ na linha).
 *   Eventos sem data (ou com data em mistério) ficam a 1 slot do anterior.
 * Retorna { xs, width, breaks }.
 */
export function computePositions(events, { mode = "uniform", slot = 240, minFactor = 0.55, maxFactor = 4 } = {}) {
  const n = events.length;
  const uniform = () => ({ xs: events.map((_, i) => i * slot), width: Math.max(n, 1) * slot, breaks: [] });
  if (mode !== "time" || n < 2) return uniform();

  const t = events.map(timeValue);
  const deltas = [];
  let last = null;
  for (const v of t) {
    if (v === null) continue;
    if (last !== null && Math.abs(v - last) > 0) deltas.push(Math.abs(v - last));
    last = v;
  }
  if (!deltas.length) return uniform();
  const sorted = [...deltas].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];

  const xs = [0];
  const breaks = [];
  let lastT = t[0];
  for (let i = 1; i < n; i++) {
    let gap = slot;
    if (t[i] !== null && lastT !== null) {
      const r = Math.abs(t[i] - lastT) / median;
      const factor = minFactor + (1 - minFactor) * Math.log2(1 + r);
      if (factor > maxFactor) breaks.push(xs[i - 1] + (maxFactor * slot) / 2 + slot / 2);
      gap = slot * Math.min(maxFactor, Math.max(minFactor, factor));
    }
    xs.push(Math.round(xs[i - 1] + gap));
    if (t[i] !== null) lastT = t[i];
  }
  return { xs, width: xs[n - 1] + slot, breaks };
}

// ── Visibilidade ────────────────────────────────────────────────────────────

/** A permissão individual do jogador vence; sem ela, vale a visibilidade geral. */
export function canUserSee(timeline, userId, isGM) {
  if (isGM) return true;
  const p = timeline?.permissions?.[userId];
  if (typeof p === "boolean") return p;
  return !!timeline?.visible;
}

/**
 * Cópia do evento como o usuário pode vê-lo. Para jogadores, remove os campos em mistério.
 * Nunca altera o original.
 */
export function maskEvent(e, isGM) {
  const out = structuredClone(e);
  out.isMysteryTitle = out.isMysteryText = out.isMysteryImg = out.isMysteryDate = false;
  if (isGM) return out;
  const m = e.mystery ?? {};
  if (m.title) { out.title = ""; out.isMysteryTitle = true; }
  if (m.text) { out.description = ""; out.tagIds = []; out.link = ""; out.isMysteryText = true; }
  if (m.img) { out.img = ""; out.isMysteryImg = true; }
  if (m.date) {
    out.dateText = ""; out.year = out.month = out.day = out.hour = out.minute = null; out.worldTime = null;
    out.isMysteryDate = true;
  }
  return out;
}

/** Eventos que o usuário pode ver, já mascarados e na ordem de exibição. */
export function eventsForViewer(timeline, { isGM, newestFirst = false }) {
  // A ordem é calculada com os dados completos para que o mistério de data não embaralhe a linha.
  return orderedEvents(timeline, { newestFirst })
    .filter(e => isGM || !e.hidden)
    .map(e => maskEvent(e, isGM));
}

// ── Eras ────────────────────────────────────────────────────────────────────

/**
 * Posiciona as eras sobre a lista de eventos exibida.
 * Uma era cujo início ou fim não está visível para este usuário não é desenhada
 * (assim um jogador não descobre eventos ocultos através de uma era).
 * Retorna { eras: [{...era, start, end, lane, status}], laneCount }.
 */
export function layoutEras(eras, displayedEvents, fallbackColor = DEFAULT_COLOR) {
  const index = new Map(displayedEvents.map((e, i) => [e.id, i]));
  const resolved = (eras ?? []).map(era => {
    const a = index.get(era.startId);
    const b = index.get(era.endId);
    if (a === undefined || b === undefined) return { ...era, status: "incomplete", lane: -1 };
    return { ...era, status: "ok", start: Math.min(a, b), end: Math.max(a, b), lane: -1, color: era.color || fallbackColor };
  });

  // Coloração gulosa de intervalos: eras mais longas primeiro, para que as aninhadas fiquem abaixo.
  const placed = resolved.filter(e => e.status === "ok")
    .sort((x, y) => x.start - y.start || (y.end - y.start) - (x.end - x.start));
  const laneEnds = [];
  for (const era of placed) {
    let lane = laneEnds.findIndex(last => last < era.start);
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = era.end;
    era.lane = lane;
    if (lane >= MAX_ERA_LANES) era.status = "overflow";
  }
  return { eras: resolved, laneCount: Math.min(laneEnds.length, MAX_ERA_LANES) };
}

// ── Estilo ──────────────────────────────────────────────────────────────────

/** Estilo "vidro" a partir de uma cor hexadecimal. */
export function glassStyle(hex) {
  let h = color(hex, DEFAULT_COLOR).slice(1);
  if (h.length === 3) h = h.split("").map(c => c + c).join("");
  h = h.slice(0, 6);
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  const mix = (c, w) => Math.round(c * (1 - w) + 255 * w);
  return `background: rgba(${r}, ${g}, ${b}, 0.18); border: 1px solid rgb(${mix(r, .45)}, ${mix(g, .45)}, ${mix(b, .45)}); color: rgb(${mix(r, .7)}, ${mix(g, .7)}, ${mix(b, .7)});`;
}

// ── Importação ──────────────────────────────────────────────────────────────

/** Converte uma linha do tempo do módulo "Timeline Builder" (brunocalado) para o nosso formato. */
export function convertTimelineBuilder(tb) {
  const effectMap = { glow: "glow", "glow-strong": "glow", float: "float", shake: "shake", pulse: "pulse", glitch: "shake" };
  const lineMap = { solid: "solid", dashed: "dashed", rough: "solid", dotted: "dotted" };
  const events = (tb.entries ?? []).map((e, i) => {
    const parsed = parseDateText(e.period);
    return {
      id: e.id,
      title: e.name,
      dateText: e.period ?? "",
      ...parsed,
      description: e.description ?? "",
      img: e.img ?? "",
      imgFocus: e.imgFocus ?? e.focus ?? undefined,
      tagIds: e.tagIds ?? [],
      icon: e.icon ?? "",
      color: e.color ?? "",
      effect: effectMap[e.effect] ?? "none",
      hidden: !!e.hidden,
      mystery: { title: !!e.mystery?.text, text: !!e.mystery?.text, img: !!e.mystery?.img, date: !!e.mystery?.timeframe },
      link: e.pageUuid ?? "",
      sort: e.sort ?? i
    };
  });
  return {
    id: tb.id,
    name: tb.name,
    visible: !!tb.visible,
    permissions: tb.userPermissions ?? {},
    color: tb.defaultColor,
    lineStyle: lineMap[tb.lineStyle] ?? "solid",
    sortMode: tb.autoSort ? "chronological" : "manual",
    showEras: tb.periodDisplay !== "none",
    events,
    eras: (tb.periods ?? []).map(p => ({ id: p.id, name: p.name, color: p.color, startId: p.startEntryId, endId: p.endEntryId }))
  };
}

/**
 * Lê um arquivo de exportação (nosso formato ou do Timeline Builder).
 * Retorna { source, timelines, tags } já normalizados, ou lança erro.
 */
export function parseImportPayload(payload) {
  if (!payload || typeof payload !== "object" || !Array.isArray(payload.timelines)) {
    throw new Error("invalid");
  }
  const fromTB = payload.moduleId === "timeline-builder"
    || payload.timelines.some(t => Array.isArray(t?.entries) && !Array.isArray(t?.events));
  const rawTimelines = fromTB ? payload.timelines.map(convertTimelineBuilder) : payload.timelines;
  const data = normalizeData({ tags: payload.tags ?? [], timelines: rawTimelines });
  return { source: fromTB ? "timeline-builder" : "arkhron-timeline", timelines: data.timelines, tags: data.tags };
}

/**
 * Aplica a importação. `items`: [{ timeline, resolution: "new" | "copy" | "replace" | "skip" }].
 * Etiquetas são mescladas por id (as existentes não são sobrescritas). Retorna novo objeto de dados.
 */
export function applyImport(data, items, tags = [], copySuffix = " (importada)") {
  const out = structuredClone(data);
  const tagIds = new Set(out.tags.map(t => t.id));
  for (const tag of tags) if (!tagIds.has(tag.id)) { out.tags.push(structuredClone(tag)); tagIds.add(tag.id); }

  for (const { timeline, resolution } of items) {
    if (resolution === "skip") continue;
    const clone = structuredClone(timeline);
    const idx = out.timelines.findIndex(t => t.id === clone.id);
    if (resolution === "replace" && idx !== -1) {
      out.timelines[idx] = clone;
    } else {
      if (idx !== -1) {
        clone.id = uid();
        clone.name = `${clone.name}${copySuffix}`;
      }
      out.timelines.push(clone);
    }
  }
  return out;
}
