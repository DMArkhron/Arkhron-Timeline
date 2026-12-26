/**
 * Arkhron - Timeline | Relatório de compatibilidade
 */

import { TEMPLATES } from "../constants.js";
import { Compat } from "../compat.js";
import { ArkhronApp } from "./base.js";

export class CompatReport extends ArkhronApp {
  static LIVE = false;

  static DEFAULT_OPTIONS = {
    id: "arktl-compat",
    classes: ["arktl-compat"],
    window: { icon: "fa-solid fa-stethoscope" },
    position: { width: 560, height: "auto" }
  };

  static PARTS = { main: { template: TEMPLATES.COMPAT } };

  get title() { return ArkhronApp.L("ARKTL.Compat.Title"); }

  async _prepareContext() {
    return {
      version: Compat.version,
      generation: Compat.generation,
      profile: Compat.profile,
      supported: Compat.supported,
      checks: Compat.checks,
      warnings: Compat.warnings,
      moduleVersion: game.modules.get("arkhron-timeline")?.version ?? "",
      calendar: Compat.hasCalendar ? (game.time.calendar?.name ?? "—") : "—"
    };
  }
}
