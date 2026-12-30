import type { AISearchSource } from "../components/AISearchWorkspace";
import { convertMathAstToPlainText } from "../google/astToDocs";
import { getNotebookSubjects, type Notebook } from "../storage/db";
import type { ContentMap } from "./useNoteContent";

/** Every subject with text, as plain text, including archived subjects. */
export function buildSearchSources(notebooks: Notebook[], content: ContentMap): AISearchSource[] {
  return notebooks.flatMap((notebook) => {
    const own = notebook.id ? content[notebook.id] : undefined;
    return [...getNotebookSubjects(notebook), ...(notebook.archivedSubjects ?? [])]
      .map((subject) => ({
        notebookName: notebook.name,
        subjectName: subject.name,
        text:
          subject.kind === "math" || subject.kind === "physics"
            ? convertMathAstToPlainText(own?.[subject.id] ?? "").text
            : (own?.[subject.id] ?? ""),
      }))
      .filter((source) => source.text.trim().length > 0);
  });
}
