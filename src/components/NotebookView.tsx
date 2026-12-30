import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { convertMathAstToPlainText } from "../google/astToDocs";
import {
  Copy,
  Ellipsis,
  FileUp,
  Archive,
  ArchiveRestore,
  CircleHelp,
  PencilLine,
  Plus,
  SpellCheck,
  Trash2,
} from "lucide-react";
import { getNotebookSubjects, type Notebook, type NotebookSubject } from "../storage/db";
import type { NotebookModuleContent } from "../notebook/notebookOps";
import { ContextualMiniPopup } from "./ContextualMiniPopup";
import { AIChat } from "./AIChat";
import { DyslexiaTrainer } from "./DyslexiaTrainer";
import { FileDropZone } from "./FileDropZone";
import { ManualToolbar, type ManualAction } from "./ManualToolbar";
import { applyTextMacroOnSpace } from "./MacroEngine";
import { MathEditor, type MathEditorHandle } from "./MathEditor";
import { Drawer } from "./editor/Drawer";
import { useDismiss } from "./editor/useDismiss";

export type { NotebookModuleContent };

type InsertFeature = "math" | "physics" | "lengua" | "ai";

interface NotebookViewProps {
  notebook: Notebook | null;
  content: NotebookModuleContent;
  activeModule: string | null;
  selectedProviderId: number | null;
  onProviderChange: (providerId: number) => void;
  onChange: (module: string, value: string) => void;
  onIngestText: (text: string) => void;
  onAddSubject: () => void;
  onRenameSubject: (subject: NotebookSubject) => void;
  onArchiveSubject: (subject: NotebookSubject) => void;
  onRestoreSubject: (subject: NotebookSubject) => void;
  onDeleteArchivedSubject: (subject: NotebookSubject) => void;
}

const LENGUA_ACTIONS: ManualAction[] = [
  { id: "lengua-a", label: "á", icon: "á" },
  { id: "lengua-e", label: "é", icon: "é" },
  { id: "lengua-n", label: "ñ", icon: "ñ" },
  { id: "lengua-preg", label: "¿", icon: "¿" },
  { id: "lengua-excl", label: "¡", icon: "¡" },
];

type Tool = "import" | "archived" | "practice" | "shortcuts";

const TOOL_TITLES: Record<Tool, string> = {
  import: "Import study material",
  archived: "Archived subjects",
  practice: "Practice tools",
  shortcuts: "Shortcuts and quick insert",
};

export function NotebookView({
  notebook,
  content,
  activeModule,
  selectedProviderId,
  onProviderChange,
  onChange,
  onIngestText,
  onAddSubject,
  onRenameSubject,
  onArchiveSubject,
  onRestoreSubject,
  onDeleteArchivedSubject,
}: NotebookViewProps) {
  const mathEditorRef = useRef<MathEditorHandle>(null);
  const physicsEditorRef = useRef<MathEditorHandle>(null);
  const lenguaTextAreaRef = useRef<HTMLTextAreaElement | null>(null);

  const [tool, setTool] = useState<Tool | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const menuRef = useRef<HTMLDetailsElement>(null);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const closeTool = useCallback(() => {
    setTool(null);
    menuRef.current?.querySelector("summary")?.focus();
  }, []);
  useDismiss(menuOpen, menuRef, closeMenu);

  const subjects = useMemo(() => (notebook ? getNotebookSubjects(notebook) : []), [notebook]);

  if (!notebook) {
    return (
      <section className="notebook">
        <div className="nb-empty">
          <p>Create a notebook to start working.</p>
        </div>
      </section>
    );
  }

  const subject = subjects.find((item) => item.id === activeModule) ?? subjects[0] ?? null;
  const archived = notebook.archivedSubjects ?? [];

  const insertIntoTextarea = (feature: "lengua", token: string) => {
    const targetRef = lenguaTextAreaRef.current;
    if (!targetRef) {
      return;
    }

    const currentValue = content[feature];
    const start = targetRef.selectionStart ?? currentValue.length;
    const end = targetRef.selectionEnd ?? currentValue.length;
    const nextValue = `${currentValue.slice(0, start)}${token}${currentValue.slice(end)}`;
    const nextCaret = start + token.length;

    onChange(feature, nextValue);

    window.requestAnimationFrame(() => {
      const freshTarget = lenguaTextAreaRef.current;
      if (!freshTarget) {
        return;
      }
      freshTarget.focus();
      freshTarget.setSelectionRange(nextCaret, nextCaret);
    });
  };

  const handleContextualInsert = (token: string, feature: InsertFeature) => {
    if (feature === "math") {
      mathEditorRef.current?.insertTokenAtCursor(token);
      return;
    }

    if (feature === "physics") {
      physicsEditorRef.current?.insertTokenAtCursor(token);
      return;
    }

    if (feature === "lengua") {
      insertIntoTextarea(feature, token);
      return;
    }

    if (feature === "ai") {
      const spacer = content.aiChat.trim().length > 0 ? "\n" : "";
      onChange("aiChat", `${content.aiChat}${spacer}${token}`);
      return;
    }
  };

  const handleTextMacroKeyDown = (
    event: React.KeyboardEvent<HTMLTextAreaElement>,
    mode: "lengua",
    module: "lengua",
  ) => {
    if (event.key !== " ") {
      return;
    }

    const target = event.currentTarget;
    const caretIndex = target.selectionStart ?? 0;
    const result = applyTextMacroOnSpace({
      mode,
      text: target.value,
      caretIndex,
    });

    if (!result.applied) {
      return;
    }

    event.preventDefault();
    onChange(module, result.nextText);

    window.requestAnimationFrame(() => {
      target.focus();
      target.setSelectionRange(result.nextCaret, result.nextCaret);
    });
  };

  const copyPlainText = async (text: string) => {
    if (!text.trim()) {
      setCopyStatus("There is nothing to copy yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyStatus("Notes copied.");
    } catch (error) {
      setCopyStatus(`Could not copy: ${error instanceof Error ? error.message : "Clipboard access unavailable."}`);
    }
  };

  const menuItem = (icon: ReactNode, label: string, run: () => void, danger = false) => (
    <button
      type="button"
      className={danger ? "menu-item menu-item--danger" : "menu-item"}
      onClick={() => {
        setMenuOpen(false);
        run();
      }}
    >
      {icon}
      {label}
    </button>
  );
  const icon = { size: 18, strokeWidth: 1.75, "aria-hidden": true } as const;

  const renderHeader = (parts: { actions?: ReactNode; copyAll?: () => void }) => (
    <header className="nb-header">
      <div className="nb-title">
        <p>{notebook.name}</p>
        <h2>{subject ? subject.name : "No subjects yet"}</h2>
      </div>
      <div className="nb-actions">
        {parts.actions}
        <details
          ref={menuRef}
          className="menu"
          open={menuOpen}
          onToggle={(event) => setMenuOpen(event.currentTarget.open)}
        >
          <summary aria-label="More actions" title="More actions">
            <Ellipsis {...icon} />
          </summary>
          <div className="menu-panel">
            {parts.copyAll && menuItem(<Copy {...icon} />, "Copy all", parts.copyAll)}
            {menuItem(<Plus {...icon} />, "Add subject", onAddSubject)}
            {subject && menuItem(<PencilLine {...icon} />, "Rename subject", () => onRenameSubject(subject))}
            {subject && menuItem(<Archive {...icon} />, "Archive subject", () => onArchiveSubject(subject), true)}
            <hr />
            {menuItem(<FileUp {...icon} />, "Import study material", () => setTool("import"))}
            {archived.length > 0 &&
              menuItem(<ArchiveRestore {...icon} />, "Archived subjects", () => setTool("archived"))}
            {menuItem(<SpellCheck {...icon} />, "Practice tools", () => setTool("practice"))}
            {menuItem(<CircleHelp {...icon} />, "Shortcuts and quick insert", () => setTool("shortcuts"))}
          </div>
        </details>
      </div>
    </header>
  );

  const renderPlainPage = (kind: "lengua" | "custom", id: string, name: string) => {
    const isLengua = kind === "lengua";
    return (
      <div className="nb-editor">
        <div className="nb-main">
          {renderHeader({ copyAll: () => void copyPlainText(content[id] ?? "") })}
          {isLengua && (
            <ManualToolbar
              title="Spanish characters"
              actions={LENGUA_ACTIONS}
              onAction={(action) => insertIntoTextarea("lengua", action.label)}
            />
          )}
          <div className="nb-desk">
            <div className="page">
              <label htmlFor={`subject-${id}`} className="sr-only">
                {name}
              </label>
              <div className="page-line page-line--fill">
                <textarea
                  id={`subject-${id}`}
                  ref={isLengua ? lenguaTextAreaRef : undefined}
                  className="page-text page-text--fill"
                  value={content[id] ?? ""}
                  onChange={(event) => onChange(id, event.target.value)}
                  placeholder="Write your notes"
                  {...(isLengua
                    ? {
                        onKeyDown: (event: React.KeyboardEvent<HTMLTextAreaElement>) =>
                          handleTextMacroKeyDown(event, "lengua", "lengua"),
                        lang: "es-ES",
                        autoComplete: "off",
                        autoCorrect: "off",
                        autoCapitalize: "off",
                        spellCheck: true,
                      }
                    : {})}
                />
              </div>
            </div>
            {isLengua && (
              <p className="nb-hint">
                Type <kbd>\a</kbd>, <kbd>\e</kbd> or <kbd>\n</kbd> and press Space for á, é and ñ.
              </p>
            )}
          </div>
          <p className="nb-status" role="status" aria-live="polite">
            {copyStatus}
          </p>
        </div>
      </div>
    );
  };

  const renderSubject = () => {
    if (!subject) {
      return (
        <div className="nb-editor">
          <div className="nb-main">
            {renderHeader({})}
            <div className="nb-empty">
              <p>Add a subject to get a page to write on.</p>
              <button type="button" className="btn btn--primary" onClick={onAddSubject}>
                Add subject
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (subject.kind === "math" || subject.kind === "physics") {
      const mode = subject.kind;
      return (
        <MathEditor
          key={`${notebook.id}-${mode}`}
          ref={mode === "math" ? mathEditorRef : physicsEditorRef}
          value={content[mode]}
          mode={mode}
          onChange={(nextValue: string) => onChange(mode, nextValue)}
          renderHeader={renderHeader}
        />
      );
    }

    if (subject.kind === "aiChat") {
      return (
        <div className="nb-editor">
          <div className="nb-main">
            {renderHeader({})}
            <div className="view nb-view">
              <AIChat
                notebookContext={[content.math, content.physics, content.lengua]
                  .map((text) => convertMathAstToPlainText(text).text.trim())
                  .filter(Boolean)
                  .join("\n\n")}
                currentValue={content.aiChat}
                selectedProviderId={selectedProviderId}
                onProviderChange={onProviderChange}
                onAppendToNotebook={(text) => {
                  const spacer = content.aiChat.trim().length > 0 ? "\n\n" : "";
                  onChange("aiChat", `${content.aiChat}${spacer}${text}`);
                }}
              />
            </div>
          </div>
        </div>
      );
    }

    return subject.kind === "lengua"
      ? renderPlainPage("lengua", "lengua", subject.name)
      : renderPlainPage("custom", subject.id, subject.name);
  };

  return (
    <section className="notebook">
      {renderSubject()}
      {tool && (
        <Drawer title={TOOL_TITLES[tool]} onClose={closeTool}>
          {tool === "shortcuts" && (
            <ContextualMiniPopup
              features={notebook.featureToggles}
              onInsert={(token, feature) => {
                closeTool();
                handleContextualInsert(token, feature);
              }}
            />
          )}
          {tool === "import" && <FileDropZone onTextIngested={onIngestText} />}
          {tool === "practice" && <DyslexiaTrainer notebook={notebook} content={content} />}
          {tool === "archived" && (
            <ul className="nb-archived">
              {archived.length === 0 && <li>No archived subjects.</li>}
              {archived.map((item) => (
                <li key={item.id}>
                  <span>{item.name}</span>
                  <button type="button" className="btn" onClick={() => onRestoreSubject(item)}>
                    Restore
                  </button>
                  <button
                    type="button"
                    className="btn btn--danger btn--icon"
                    aria-label={`Delete ${item.name} permanently`}
                    title="Delete permanently"
                    onClick={() => onDeleteArchivedSubject(item)}
                  >
                    <Trash2 {...icon} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Drawer>
      )}
    </section>
  );
}
