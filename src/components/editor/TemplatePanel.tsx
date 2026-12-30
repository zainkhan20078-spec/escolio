import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { EquationTemplate } from "../mathEditorTemplates";
import { MathFormula } from "./MathFormula";
import { useDismiss } from "./useDismiss";

interface TemplatePanelProps {
  title: string;
  templates: EquationTemplate[];
  /** Only meaningful where the panel is a drawer; the wide column is always shown. */
  open: boolean;
  /** Preview keeps the column in place but takes it out of use. */
  disabled: boolean;
  onClose: () => void;
  onInsert: (templateId: string) => void;
}

export function TemplatePanel({ title, templates, open, disabled, onClose, onInsert }: TemplatePanelProps) {
  const [query, setQuery] = useState("");
  const panelRef = useRef<HTMLElement>(null);
  const findRef = useRef<HTMLInputElement>(null);
  useDismiss(open, panelRef, onClose);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    const panel = panelRef.current;
    findRef.current?.focus({ preventScroll: true });
    return () => {
      // Hand focus back to the button that opened the drawer, unless it has already moved on.
      if (panel?.contains(document.activeElement) && opener instanceof HTMLElement) opener.focus();
    };
  }, [open]);

  const needle = query.trim().toLowerCase();
  const matches = templates.filter((template) =>
    `${template.label} ${template.topic} ${template.description}`.toLowerCase().includes(needle),
  );
  const topics = Array.from(new Set(matches.map((template) => template.topic)));

  return (
    <>
      {open && <div className="nb-scrim nb-scrim--templates" />}
      <aside
        ref={panelRef}
        inert={disabled}
        className={open ? "nb-templates is-open" : "nb-templates"}
        aria-label={title}
      >
        <header className="panel-head">
          <h3>{title}</h3>
          <button
            type="button"
            className="btn btn--icon btn--quiet nb-templates-close"
            aria-label="Close templates"
            title="Close"
            onClick={onClose}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>
        <label className="tpl-find">
          <Search size={18} strokeWidth={1.75} aria-hidden="true" />
          <span className="sr-only">Find a template</span>
          <input
            ref={findRef}
            className="input"
            type="search"
            placeholder="Find a formula"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div className="panel-body">
          {topics.length === 0 && <p className="tpl-none">No template matches “{query}”.</p>}
          {topics.map((topic) => (
            <section key={topic} className="tpl-group">
              <h4>{topic}</h4>
              <ul>
                {matches
                  .filter((template) => template.topic === topic)
                  .map((template) => (
                    <li key={template.id}>
                      {/* Keep the caret where it is so the template lands after the current line. */}
                      <button
                        type="button"
                        className="tpl-row"
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => onInsert(template.id)}
                      >
                        <MathFormula value={template.formula} />
                        <span>{template.label}</span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </aside>
    </>
  );
}
