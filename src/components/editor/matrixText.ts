/** A matrix or determinant written in an atom slot, e.g. "[a b; c d]" or "|1 2; 3 4|". */
export interface MatrixText {
  kind: "matrix" | "determinant";
  rows: string[][];
}

export const EMPTY_CELL = "□";

export function parseMatrixText(text: string): MatrixText | null {
  const match = /^\s*(?:\[([^[\]|]*;[^[\]|]*)\]|\|([^[\]|]*;[^[\]|]*)\|)\s*$/.exec(text);
  if (!match) return null;
  const rows = (match[1] ?? match[2]).split(";").map((line) => line.split(/[ \t]+/).filter(Boolean));
  const width = rows[0].length;
  if (width < 2 || rows.some((cells) => cells.length !== width)) return null;
  return {
    kind: match[1] === undefined ? "determinant" : "matrix",
    rows: rows.map((cells) => cells.map((cell) => (cell === EMPTY_CELL ? "" : cell))),
  };
}

export function formatMatrixText(matrix: MatrixText): string {
  const body = matrix.rows
    .map((cells) => cells.map((cell) => cell.replace(/[;[\]|]/g, "").replace(/ /g, "\u00a0") || EMPTY_CELL).join(" "))
    .join("; ");
  return matrix.kind === "matrix" ? `[${body}]` : `|${body}|`;
}
