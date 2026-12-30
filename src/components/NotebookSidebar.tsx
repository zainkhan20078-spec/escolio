import { useEffect, useRef, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ChevronRight,
  Ellipsis,
  PenLine,
  Plus,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { getNotebookSubjects, type Notebook, type NotebookSubject } from "../storage/db";
import { firstEnabledModule } from "../notebook/notebookOps";
import { Menu, MenuItem } from "./shell/Menu";

export interface NotebookSidebarProps {
  notebooks: Notebook[];
  activeNotebookId: number | null;
  activeModule: string | null;
  /** Off outside the editor, where the current nav item is already "where you are". */
  markCurrent: boolean;
  expandedNotebookIds: number[];
  onOpenNotebook: (notebook: Notebook, module: string | null) => void;
  onToggleExpand: (notebookId: number) => void;
  onCreateNotebook: () => void;
  onOpenSettings: (notebookId: number) => void;
  onMoveNotebook: (notebookId: number, direction: "up" | "down") => void;
  onDeleteNotebook: (notebookId: number) => void;
  onAddSubject: (notebookId: number) => void;
  onRenameSubject: (notebookId: number, subject: NotebookSubject) => void;
  onArchiveSubject: (notebookId: number, subject: NotebookSubject) => void;
  onRestoreSubject: (notebookId: number, subject: NotebookSubject) => void;
  onSearch: (query: string) => void;
}

const icon = { size: 18, strokeWidth: 1.75 } as const;

type NotebookNodeProps = Omit<NotebookSidebarProps, "notebooks" | "onCreateNotebook" | "onSearch"> & {
  notebook: Notebook & { id: number };
  position: number;
  total: number;
  needle: string;
};

function NotebookNode({
  notebook,
  position,
  total,
  needle,
  activeNotebookId,
  activeModule,
  markCurrent,
  expandedNotebookIds,
  ...actions
}: NotebookNodeProps) {
  const { id } = notebook;
  const isCurrent = id === activeNotebookId;
  const nameMatches = notebook.name.toLowerCase().includes(needle);
  const matching = (subject: NotebookSubject) => nameMatches || subject.name.toLowerCase().includes(needle);
  const subjects = getNotebookSubjects(notebook).filter(matching);
  const archived = notebook.archivedSubjects ?? [];
  const isExpanded = (needle !== "" && !nameMatches) || expandedNotebookIds.includes(id);
  // With no subject to mark, the notebook itself is "where you are".
  const markName =
    markCurrent && isCurrent && !getNotebookSubjects(notebook).some((subject) => subject.id === activeModule);

  return (
    <li>
      <div className="shelf-row">
        <button
          type="button"
          className="shelf-chevron"
          aria-expanded={isExpanded}
          aria-label={`${isExpanded ? "Collapse" : "Expand"} ${notebook.name}`}
          title={isExpanded ? "Collapse" : "Expand"}
          onClick={() => actions.onToggleExpand(id)}
        >
          <ChevronRight {...icon} />
        </button>
        <button
          type="button"
          className={isCurrent ? "shelf-name shelf-name--current" : "shelf-name"}
          title={notebook.name}
          onClick={() => actions.onOpenNotebook(notebook, firstEnabledModule(notebook))}
        >
          <span className={markName ? "shelf-text marked" : "shelf-text"}>{notebook.name}</span>
        </button>
        <Menu label={`Options for ${notebook.name}`} triggerClassName="shelf-more" trigger={<Ellipsis {...icon} />}>
          <MenuItem icon={<SlidersHorizontal {...icon} />} onClick={() => actions.onOpenSettings(id)}>
            Notebook settings
          </MenuItem>
          <MenuItem
            icon={<ArrowUp {...icon} />}
            disabled={position === 0}
            onClick={() => actions.onMoveNotebook(id, "up")}
          >
            Move up
          </MenuItem>
          <MenuItem
            icon={<ArrowDown {...icon} />}
            disabled={position === total - 1}
            onClick={() => actions.onMoveNotebook(id, "down")}
          >
            Move down
          </MenuItem>
          <MenuItem icon={<Trash2 {...icon} />} danger onClick={() => actions.onDeleteNotebook(id)}>
            Delete notebook
          </MenuItem>
        </Menu>
      </div>

      {isExpanded && (
        <div className="shelf-children">
          <ul>
            {subjects.map((subject) => {
              const active = isCurrent && activeModule === subject.id;
              return (
                <li className="shelf-row" key={subject.id}>
                  <button
                    type="button"
                    className="shelf-subject"
                    aria-current={active ? "true" : undefined}
                    title={subject.name}
                    onClick={() => actions.onOpenNotebook(notebook, subject.id)}
                  >
                    <span className={active && markCurrent ? "shelf-text marked" : "shelf-text"}>{subject.name}</span>
                  </button>
                  <Menu
                    label={`Options for ${subject.name}`}
                    triggerClassName="shelf-more"
                    trigger={<Ellipsis {...icon} />}
                  >
                    <MenuItem icon={<PenLine {...icon} />} onClick={() => actions.onRenameSubject(id, subject)}>
                      Rename subject
                    </MenuItem>
                    <MenuItem icon={<Archive {...icon} />} onClick={() => actions.onArchiveSubject(id, subject)}>
                      Archive subject
                    </MenuItem>
                  </Menu>
                </li>
              );
            })}
          </ul>
          {archived.length > 0 && (
            <details className="shelf-shelved">
              <summary>
                <ChevronRight {...icon} />
                Archived ({archived.length})
              </summary>
              <ul>
                {archived.map((subject) => (
                  <li className="shelf-row" key={subject.id}>
                    <span className="shelf-subject" title={subject.name}>
                      <span className="shelf-text">{subject.name}</span>
                    </span>
                    <button
                      type="button"
                      className="shelf-more"
                      aria-label={`Restore ${subject.name}`}
                      title="Restore"
                      onClick={() => actions.onRestoreSubject(id, subject)}
                    >
                      <ArchiveRestore {...icon} />
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <button type="button" className="shelf-add" onClick={() => actions.onAddSubject(id)}>
            <Plus {...icon} />
            Add subject
          </button>
        </div>
      )}
    </li>
  );
}

export function NotebookSidebar({ notebooks, onCreateNotebook, onSearch, ...rest }: NotebookSidebarProps) {
  const [query, setQuery] = useState("");
  const treeRef = useRef<HTMLUListElement>(null);
  const findRef = useRef<HTMLInputElement>(null);
  const rows = notebooks.reduce((total, notebook) => total + 1 + getNotebookSubjects(notebook).length, 0);
  const previousRows = useRef(rows);

  const { activeNotebookId, activeModule } = rest;
  useEffect(() => {
    treeRef.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest" });
  }, [activeNotebookId, activeModule, notebooks.length]);

  // Deleting or archiving removes the button that had focus; keep the keyboard in the list.
  useEffect(() => {
    const removed = rows < previousRows.current;
    previousRows.current = rows;
    const focused = document.activeElement;
    if (removed && (focused === document.body || focused instanceof HTMLDialogElement)) findRef.current?.focus();
  }, [rows]);

  const needle = query.trim().toLowerCase();
  const visible = notebooks.filter((notebook) =>
    [notebook, ...getNotebookSubjects(notebook), ...(notebook.archivedSubjects ?? [])].some((item) =>
      item.name.toLowerCase().includes(needle),
    ),
  );

  return (
    <section className="shelf" aria-label="Notebooks">
      <div className="shelf-heading">
        <h2>Notebooks</h2>
        <button
          type="button"
          className="shelf-more"
          onClick={onCreateNotebook}
          aria-label="New notebook"
          title="New notebook"
        >
          <Plus {...icon} />
        </button>
      </div>
      <form
        className="shelf-find"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (needle) onSearch(query);
        }}
      >
        <input
          ref={findRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Find notebook or subject"
          placeholder="Find notebook or subject"
        />
        {needle && (
          <button
            type="submit"
            className="shelf-more"
            aria-label="Search notes and ask AI"
            title="Search notes and ask AI"
          >
            <ArrowRight {...icon} />
          </button>
        )}
      </form>
      <ul className="shelf-tree" ref={treeRef}>
        {visible.map((notebook) =>
          notebook.id ? (
            <NotebookNode
              key={notebook.id}
              {...rest}
              notebook={notebook as Notebook & { id: number }}
              position={notebooks.indexOf(notebook)}
              total={notebooks.length}
              needle={needle}
            />
          ) : null,
        )}
        {notebooks.length === 0 && <li className="shelf-empty">Create a notebook to get started.</li>}
        {notebooks.length > 0 && visible.length === 0 && (
          <li className="shelf-empty">No match. Press Enter to search inside your notes.</li>
        )}
      </ul>
    </section>
  );
}
