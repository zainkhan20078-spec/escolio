import { MathFormula } from "./editor/MathFormula";
import { ACTION_GLYPHS } from "./editor/glyphs";

export interface ManualAction {
  id: string;
  label: string;
  icon: string;
  hint?: string;
}

interface ManualToolbarProps {
  /** Accessible name of the strip. */
  title: string;
  actions: ManualAction[];
  onAction: (action: ManualAction) => void;
}

/** One sideways-scrolling row of structure buttons, each showing the maths it inserts. */
export function ManualToolbar({ title, actions, onAction }: ManualToolbarProps) {
  if (actions.length === 0) {
    return null;
  }

  return (
    <div className="strip" role="toolbar" aria-label={title}>
      {actions.map((action) => {
        const glyph = ACTION_GLYPHS[action.id];
        return (
          <button
            key={action.id}
            type="button"
            className="strip-button"
            // Keeps the caret in the field the symbol is meant for.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => onAction(action)}
            aria-label={action.label}
            title={action.hint ?? action.label}
          >
            {glyph ? (
              <MathFormula value={glyph} />
            ) : (
              <span aria-hidden="true">{action.label.length <= 3 ? action.label : action.icon}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
