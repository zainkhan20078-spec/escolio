import { useMemo } from "react";
import type { FeatureToggles } from "../storage/db";
import { getHotkeysForFeatureSet } from "../utils/hotkeyRegistry";
import { ManualToolbar, type ManualAction } from "./ManualToolbar";

interface ContextualMiniPopupProps {
  features: FeatureToggles;
  onInsert: (token: string, feature: "math" | "physics" | "lengua" | "ai") => void;
}

function toManualActions(features: FeatureToggles): ManualAction[] {
  const actions: ManualAction[] = [];

  if (features.math) {
    actions.push({ id: "math-fraction", label: "Fraction", icon: "a/b", hint: "Insert \\frac" });
    actions.push({ id: "math-derivative", label: "Derivative", icon: "d/dx", hint: "Insert \\der" });
    actions.push({ id: "math-vector", label: "Vector", icon: "->v", hint: "Insert \\vec" });
    actions.push({ id: "math-limit", label: "Limit", icon: "lim", hint: "Insert \\lim" });
  }

  if (features.physics) {
    actions.push({ id: "physics-integral", label: "Integral", icon: "int", hint: "Insert \\int" });
    actions.push({ id: "physics-si", label: "SI", icon: "SI", hint: "Insert SI placeholder" });
    actions.push({ id: "physics-ohm", label: "Ohm", icon: "Ohm", hint: "Insert Ω" });
  }

  if (features.lengua) {
    actions.push({ id: "lengua-a", label: "á", icon: "a~", hint: "Insert á" });
    actions.push({ id: "lengua-n", label: "ñ", icon: "n~", hint: "Insert ñ" });
    actions.push({ id: "lengua-preg", label: "¿", icon: "?", hint: "Insert ¿" });
  }

  return actions;
}

function resolveManualAction(
  actionId: string,
): { feature: "math" | "physics" | "lengua" | "ai"; token: string } | null {
  const map: Record<string, { feature: "math" | "physics" | "lengua" | "ai"; token: string }> = {
    "math-fraction": { feature: "math", token: "\\frac" },
    "math-derivative": { feature: "math", token: "\\der" },
    "math-vector": { feature: "math", token: "\\vec" },
    "math-limit": { feature: "math", token: "\\lim" },
    "physics-integral": { feature: "physics", token: "\\int" },
    "physics-si": { feature: "physics", token: "[SI: ]" },
    "physics-ohm": { feature: "physics", token: "Ω" },
    "lengua-a": { feature: "lengua", token: "á" },
    "lengua-n": { feature: "lengua", token: "ñ" },
    "lengua-preg": { feature: "lengua", token: "¿" },
  };

  return map[actionId] ?? null;
}

/** Quick insert and the shortcut list, shown in the notebook's drawer. */
export function ContextualMiniPopup({ features, onInsert }: ContextualMiniPopupProps) {
  const hotkeys = useMemo(() => getHotkeysForFeatureSet(features), [features]);
  const manualActions = useMemo(() => toManualActions(features), [features]);

  return (
    <div className="shortcuts">
      <h4>Quick insert</h4>
      <ManualToolbar
        title="Quick insert"
        actions={manualActions}
        onAction={(action) => {
          const resolved = resolveManualAction(action.id);
          if (resolved) onInsert(resolved.token, resolved.feature);
        }}
      />
      <h4>Keyboard shortcuts</h4>
      <dl>
        {hotkeys.map((hotkey) => (
          <div key={hotkey.id}>
            <dt>{hotkey.label}</dt>
            <dd>
              <kbd>{hotkey.combo}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
