import { Fragment, useMemo, useState } from "react";
import { HOTKEY_REGISTRY, type HotkeyScope } from "../utils/hotkeyRegistry";

interface ShortcutRow {
  id: string;
  label: string;
  description: string;
  combo: string;
  scope: HotkeyScope;
}

// Keys handled inside the equation editor, which are not in the global registry.
const EDITOR_ROWS: ShortcutRow[] = [
  { id: "nextBox", label: "Next box", description: "Move to the next box of an equation.", combo: "enter" },
  { id: "noteLine", label: "Note line", description: "Add a line of text under an equation.", combo: "shift+enter" },
  { id: "undo", label: "Undo", description: "Undo the last change.", combo: "ctrl+z" },
  { id: "redo", label: "Redo", description: "Bring it back. Ctrl+Y also works.", combo: "ctrl+shift+z" },
].map((row) => ({ ...row, scope: "math" as const }));

const GROUPS: Array<{ scope: HotkeyScope; title: string; hint?: string }> = [
  { scope: "global", title: "Anywhere" },
  {
    scope: "math",
    title: "Math and Physics equations",
    hint: "For words that start with \\, type them and press Space.",
  },
  { scope: "physics", title: "Physics", hint: "Type the word and press Space." },
  { scope: "lengua", title: "Lengua", hint: "Type the word and press Space." },
  { scope: "ai", title: "AI Assistant" },
];

const KEY_NAMES: Record<string, string> = {
  ctrl: "Ctrl",
  shift: "Shift",
  alt: "Alt",
  enter: "Enter",
  space: "Space",
};

function Keys({ combo }: { combo: string }) {
  const keys = combo.split(/ \+ |\+/).map((key) => KEY_NAMES[key] ?? (key.length === 1 ? key.toUpperCase() : key));
  return (
    <>
      {keys.map((key, index) => (
        <Fragment key={index}>
          {index > 0 && " "}
          <kbd>{key}</kbd>
        </Fragment>
      ))}
    </>
  );
}

const ALL_ROWS: ShortcutRow[] = [...HOTKEY_REGISTRY, ...EDITOR_ROWS];

export function HelpTab() {
  const [query, setQuery] = useState("");

  const groups = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    const rows = ALL_ROWS.filter((row) => {
      const title = GROUPS.find((group) => group.scope === row.scope)?.title ?? "";
      return !normalized || [row.label, row.description, row.combo, title].join(" ").toLowerCase().includes(normalized);
    });
    return GROUPS.map((group) => ({ ...group, rows: rows.filter((row) => row.scope === group.scope) })).filter(
      (group) => group.rows.length > 0,
    );
  }, [query]);

  return (
    <section className="help-view">
      <h1 className="view-title">Help</h1>

      <div className="shortcuts">
        <h2>Shortcuts</h2>
        <input
          type="search"
          className="input"
          aria-label="Find a shortcut"
          placeholder="Find a shortcut"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {groups.length === 0 && (
          <p className="results-empty" role="status">
            No shortcut matches “{query.trim()}”. Try a word such as fraction or backup.
          </p>
        )}
        {groups.map((group) => (
          <div key={group.scope} className="shortcut-group">
            <h3>{group.title}</h3>
            {group.hint && <p className="field-hint">{group.hint}</p>}
            <dl>
              {group.rows.map((row) => (
                <div key={row.id} className="shortcut">
                  <dt>{row.label}</dt>
                  <dd className="shortcut-keys">
                    <Keys combo={row.combo} />
                  </dd>
                  <dd className="shortcut-text">{row.description}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>

      <div className="help-text">
        <h2>Connect an AI provider</h2>
        <p>
          To ask questions you need an API key, a kind of password from an AI service. Gemini, Groq and OpenRouter are
          already listed.
        </p>
        <ol>
          <li>Create a key on the provider's website.</li>
          <li>
            Choose <strong>AI key</strong> at the bottom of the left bar (in the menu on a narrow window), pick the
            provider and paste the key.
          </li>
          <li>Ask your question in Search, or in a notebook's AI Assistant.</li>
        </ol>
        <p>
          The key is encrypted and kept in this browser. Your question, and the notes or files that go with it, are sent
          to the provider you chose.
        </p>
      </div>

      <div className="help-text">
        <h2>Sync with Google Docs</h2>
        <p>
          Your notes are saved on this device as you type. To copy them to Google Docs as well, choose{" "}
          <strong>Connect Google Docs</strong> at the bottom of the left bar (on a narrow window, at the bottom of the
          notebook list) and sign in to Google. Every subject is copied, including ones you added or archived.
        </p>
        <p>
          The Doc is a mirror. Each sync replaces what is in it with your latest notes, so do not write anything in the
          Doc itself that you want to keep.
        </p>
        <p>
          Without internet, changes wait on your device and are sent when you are back online. Progress shows how many
          are waiting and whether the last sync failed.
        </p>
      </div>

      <div className="help-text">
        <h2>Back up your work</h2>
        <p>
          Choose <strong>Backup</strong> at the bottom of the left bar (in the menu on a narrow window) and export a
          backup file. Do it often, and keep the file private.
        </p>
        <p>
          Importing a backup replaces everything you have now. On another computer or browser profile you need to enter
          your API keys again.
        </p>
      </div>
    </section>
  );
}
