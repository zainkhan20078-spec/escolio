/*
 * IndexedDB writes are asynchronous and die with the page. localStorage is synchronous, so text
 * that has not been committed when the panel closes is parked here and saved on the next start.
 */
import { db, type JsonValue } from "../storage/db";
import { enqueueNotebookChange } from "../notebook/syncQueue";

export const JOURNAL_KEY = "escolio:save-journal";

export interface JournalEntry {
  notebookId: number;
  content: Record<string, JsonValue>;
  /** When the student made the change, comparable with Note.lastEdited. */
  timestamp: number;
}

function isEntry(value: unknown): value is JournalEntry {
  const entry = value as Partial<JournalEntry> | null;
  return (
    typeof entry?.notebookId === "number" &&
    typeof entry.timestamp === "number" &&
    typeof entry.content === "object" &&
    entry.content !== null &&
    !Array.isArray(entry.content)
  );
}

export function readJournal(): JournalEntry[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(JOURNAL_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

function store(entries: JournalEntry[]): void {
  try {
    if (entries.length) localStorage.setItem(JOURNAL_KEY, JSON.stringify(entries));
    else localStorage.removeItem(JOURNAL_KEY);
  } catch (error) {
    // Quota or blocked storage: the ordinary save is still attempted.
    console.warn("Unable to update the save journal.", error);
  }
}

export function addToJournal(entries: JournalEntry[]): void {
  if (!entries.length) return;
  const added = new Set(entries.map((entry) => entry.notebookId));
  store([...readJournal().filter((entry) => !added.has(entry.notebookId)), ...entries]);
}

/** Drops a notebook's entry, unless it holds a change newer than `savedUpTo`. */
export function removeFromJournal(notebookId: number, savedUpTo = Infinity): void {
  const entries = readJournal();
  const kept = entries.filter((entry) => entry.notebookId !== notebookId || entry.timestamp > savedUpTo);
  if (kept.length !== entries.length) store(kept);
}

export function clearJournal(): void {
  store([]);
}

/** The normal save path: write the note, queue it for sync, then retire the journal entry. */
export async function writeNote({ notebookId, content, timestamp }: JournalEntry): Promise<void> {
  await db.transaction("rw", db.notes, async () => {
    const existing = await db.notes.where("notebookId").equals(notebookId).first();
    if (existing?.id) {
      await db.notes.update(existing.id, { content, lastEdited: timestamp });
    } else {
      await db.notes.add({ notebookId, content, lastEdited: timestamp });
    }
  });
  await enqueueNotebookChange(notebookId, content);
  removeFromJournal(notebookId, timestamp);
}

/** Applies what the last session could not commit. Entries for deleted notebooks are dropped. */
export async function recoverJournal(notebookIds: ReadonlySet<number>): Promise<void> {
  for (const entry of readJournal()) {
    const note = notebookIds.has(entry.notebookId)
      ? await db.notes.where("notebookId").equals(entry.notebookId).first()
      : undefined;
    // An equal time means the note was written but the page may have died before it was queued.
    if (notebookIds.has(entry.notebookId) && (!note || entry.timestamp >= note.lastEdited)) {
      await writeNote(entry);
    } else {
      removeFromJournal(entry.notebookId, entry.timestamp);
    }
  }
}
