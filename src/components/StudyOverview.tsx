import { convertMathAstToPlainText } from "../google/astToDocs";
import type { NotebookModuleContent } from "../notebook/notebookOps";
import type { SyncSnapshot } from "../notebook/syncQueue";
import { getNotebookSubjects, type Notebook, type NotebookSubjectKind } from "../storage/db";

interface StudyOverviewProps {
  notebooks: Notebook[];
  content: Record<number, NotebookModuleContent>;
  syncSnapshot: SyncSnapshot;
  onOpenNotebook: (notebook: Notebook, subjectId: string | null) => void;
}

// What an equation with nothing typed in it renders as.
const EMPTY_STRUCTURES = /lim_\{\}|integral_\{\}\^\{\}|sqrt\(\)|d\/d\(\)|vector\(\)/g;

/** Words the student can read in one subject. Math and physics are stored as serialized ASTs. */
export function countSubjectWords(kind: NotebookSubjectKind, raw: string): number {
  const text =
    kind === "math" || kind === "physics"
      ? convertMathAstToPlainText(raw)
          .text.replace(/\[Equation\] /g, "")
          .replace(EMPTY_STRUCTURES, "")
      : raw;
  return text.split(/\s+/).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}

const number = (value: number) => value.toLocaleString("en-US");
const plural = (value: number, noun: string) => `${number(value)} ${noun}${value === 1 ? "" : "s"}`;

function syncSummary({ queuedCount, lastSyncedAt, lastError }: SyncSnapshot): string {
  const pending = queuedCount ? `${plural(queuedCount, "change")} waiting to sync.` : "No changes waiting to sync.";
  const last = lastSyncedAt
    ? `Last synced with Google Docs on ${new Date(lastSyncedAt).toLocaleString("en-GB", {
        day: "numeric",
        month: "long",
        hour: "2-digit",
        minute: "2-digit",
      })}.`
    : "Not synced with Google Docs yet.";
  return `${pending} ${last}${lastError ? ` Last error: ${lastError}` : ""}`;
}

export function StudyOverview({ notebooks, content, syncSnapshot, onOpenNotebook }: StudyOverviewProps) {
  const groups = notebooks.map((notebook) => {
    const notes = notebook.id ? content[notebook.id] : undefined;
    return {
      notebook,
      subjects: getNotebookSubjects(notebook).map((subject) => ({
        ...subject,
        words: countSubjectWords(subject.kind, notes?.[subject.id] ?? ""),
      })),
    };
  });
  const written = groups.flatMap((group) => group.subjects).filter((subject) => subject.words > 0);
  const total = written.reduce((sum, subject) => sum + subject.words, 0);
  const notebookCount = groups.filter((group) => group.subjects.some((subject) => subject.words > 0)).length;
  const max = Math.max(1, ...written.map((subject) => subject.words));

  return (
    <section className="progress-view">
      <h1 className="view-title">Progress</h1>
      <p className="progress-lead">
        {total
          ? `Your notes hold ${plural(total, "word")} across ${plural(written.length, "subject")} in ${plural(notebookCount, "notebook")}.`
          : "Your notes are empty so far. Open a subject and write your first line."}
      </p>

      <div className="progress-sheet sheet">
        {groups.map(({ notebook, subjects }) => (
          <div key={notebook.id} className="progress-notebook">
            <h2>{notebook.name}</h2>
            {subjects.length === 0 ? (
              <p className="results-empty">No subjects in this notebook.</p>
            ) : (
              <ul>
                {subjects.map((subject) => (
                  <li key={subject.id}>
                    <button type="button" onClick={() => onOpenNotebook(notebook, subject.id)}>
                      {subject.name}
                    </button>
                    <span className="progress-track" aria-hidden="true">
                      {subject.words > 0 && <span style={{ width: `${(subject.words / max) * 100}%` }} />}
                    </span>
                    <span className="progress-count">{subject.words ? plural(subject.words, "word") : "Empty"}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <p className={syncSnapshot.lastError ? "notice" : "view-note"}>{syncSummary(syncSnapshot)}</p>
    </section>
  );
}
