import type { FeatureToggles } from "../storage/db";

export type HotkeyScope = "global" | "math" | "physics" | "lengua" | "ai";
export type HotkeyFeature = "core" | "math" | "physics" | "lengua" | "ai";

export interface HotkeyDefinition {
  id: string;
  label: string;
  description: string;
  combo: string;
  scope: HotkeyScope;
  feature: HotkeyFeature;
  manualInsert?: string;
  macroToken?: string;
}

export const HOTKEY_REGISTRY: HotkeyDefinition[] = [
  {
    id: "openHelp",
    label: "Open Help",
    description: "Show this page.",
    combo: "ctrl+shift+h",
    scope: "global",
    feature: "core",
  },
  {
    id: "newNotebook",
    label: "New notebook",
    description: "Create a notebook.",
    combo: "ctrl+shift+n",
    scope: "global",
    feature: "core",
  },
  {
    id: "exportData",
    label: "Export backup",
    description: "Save a backup file of your notebooks.",
    combo: "ctrl+shift+e",
    scope: "global",
    feature: "core",
  },
  {
    id: "importData",
    label: "Import backup",
    description: "Choose a backup file. Importing replaces what you have now.",
    combo: "ctrl+shift+i",
    scope: "global",
    feature: "core",
  },
  {
    id: "openTabSettings",
    label: "Notebook settings",
    description: "Open the settings of the current notebook.",
    combo: "ctrl+,",
    scope: "global",
    feature: "core",
  },
  {
    id: "screenCaptureRead",
    label: "Read the screen",
    description: "Read the text on the visible tab into your AI Assistant notes.",
    combo: "alt+s",
    scope: "global",
    feature: "core",
  },
  {
    id: "inlineMath",
    label: "New equation",
    description: "While writing a note line in Math or Physics, add an equation below it.",
    combo: "ctrl+m",
    scope: "math",
    feature: "math",
  },
  {
    id: "fractionMacro",
    label: "Fraction",
    description: "Makes a fraction.",
    combo: "\\frac + space",
    scope: "math",
    feature: "math",
    macroToken: "\\frac",
  },
  {
    id: "derivativeMacro",
    label: "Derivative",
    description: "Makes a derivative.",
    combo: "\\der + space",
    scope: "math",
    feature: "math",
    macroToken: "\\der",
  },
  {
    id: "vectorMacro",
    label: "Vector",
    description: "Makes a vector.",
    combo: "\\vec + space",
    scope: "math",
    feature: "math",
    macroToken: "\\vec",
    manualInsert: "\\vec",
  },
  {
    id: "limitMacro",
    label: "Limit",
    description: "Makes a limit.",
    combo: "\\lim + space",
    scope: "math",
    feature: "math",
    macroToken: "\\lim",
  },
  {
    id: "integralMacro",
    label: "Integral",
    description: "Makes an integral.",
    combo: "\\int + space",
    scope: "physics",
    feature: "physics",
    macroToken: "\\int",
    manualInsert: "\\int",
  },
  {
    id: "siMacro",
    label: "SI unit",
    description: "Adds a space for an SI unit in a note line.",
    combo: "\\si + space",
    scope: "physics",
    feature: "physics",
    macroToken: "\\si",
    manualInsert: "[SI: ]",
  },
  {
    id: "ohmMacro",
    label: "Ohm",
    description: "Writes Ω in a note line.",
    combo: "\\ohm + space",
    scope: "physics",
    feature: "physics",
    macroToken: "\\ohm",
    manualInsert: "Ω",
  },
  {
    id: "mpsMacro",
    label: "Metres per second",
    description: "Writes m/s in a note line.",
    combo: "\\mps + space",
    scope: "physics",
    feature: "physics",
    macroToken: "\\mps",
    manualInsert: "m/s",
  },
  {
    id: "accentA",
    label: "á",
    description: "a with an accent.",
    combo: "\\a + space",
    scope: "lengua",
    feature: "lengua",
    macroToken: "\\a",
    manualInsert: "á",
  },
  {
    id: "accentE",
    label: "é",
    description: "e with an accent.",
    combo: "\\e + space",
    scope: "lengua",
    feature: "lengua",
    macroToken: "\\e",
    manualInsert: "é",
  },
  {
    id: "enye",
    label: "ñ",
    description: "The Spanish letter eñe.",
    combo: "\\n + space",
    scope: "lengua",
    feature: "lengua",
    macroToken: "\\n",
    manualInsert: "ñ",
  },
  {
    id: "questionOpen",
    label: "¿",
    description: "Opening question mark.",
    combo: "\\abrirpreg + space",
    scope: "lengua",
    feature: "lengua",
    macroToken: "\\abrirpreg",
    manualInsert: "¿",
  },
];

export function getHotkeyById(id: string): HotkeyDefinition | undefined {
  return HOTKEY_REGISTRY.find((hotkey) => hotkey.id === id);
}

export function getHotkeysForFeatureSet(featureToggles: FeatureToggles): HotkeyDefinition[] {
  const enabledFeatures: HotkeyFeature[] = ["core"];
  if (featureToggles.math) enabledFeatures.push("math");
  if (featureToggles.physics) enabledFeatures.push("physics");
  if (featureToggles.lengua) enabledFeatures.push("lengua");
  if (featureToggles.aiChat) enabledFeatures.push("ai");

  return HOTKEY_REGISTRY.filter((hotkey) => enabledFeatures.includes(hotkey.feature));
}

function parseCombo(combo: string): { ctrl: boolean; alt: boolean; shift: boolean; key: string } | null {
  if (combo.includes("\\") || combo.includes("space")) {
    return null;
  }

  const parts = combo.toLowerCase().split("+");
  const key = parts[parts.length - 1];

  return {
    ctrl: parts.includes("ctrl"),
    alt: parts.includes("alt"),
    shift: parts.includes("shift"),
    key,
  };
}

function normalizeEventKey(event: KeyboardEvent): string {
  if (event.key === ",") {
    return ",";
  }

  return event.key.toLowerCase();
}

export function findMatchingGlobalHotkey(event: KeyboardEvent): HotkeyDefinition | null {
  for (const hotkey of HOTKEY_REGISTRY) {
    if (hotkey.scope !== "global") {
      continue;
    }

    const parsed = parseCombo(hotkey.combo);
    if (!parsed) {
      continue;
    }

    if (event.ctrlKey !== parsed.ctrl || event.altKey !== parsed.alt || event.shiftKey !== parsed.shift) {
      continue;
    }

    if (normalizeEventKey(event) === parsed.key) {
      return hotkey;
    }
  }

  return null;
}
