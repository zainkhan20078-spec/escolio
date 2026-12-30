/** Tiny builders for the static formulas shown in the toolbar and template list (rendered as MathML). */
export type Formula = string | { tag: string; attrs?: Record<string, string>; children: Formula[] };

const el = (tag: string, children: Formula[], attrs?: Record<string, string>): Formula => ({ tag, attrs, children });

export const mi = (text: string): Formula => el("mi", [text]);
/** Upright identifier: function names, units and labels. */
export const mu = (text: string): Formula => el("mi", [text], { mathvariant: "normal" });
export const mn = (text: string): Formula => el("mn", [text]);
export const mo = (text: string, attrs?: Record<string, string>): Formula => el("mo", [text], attrs);
export const row = (...children: Formula[]): Formula => el("mrow", children);
export const frac = (top: Formula, bottom: Formula): Formula => el("mfrac", [top, bottom]);
export const sup = (base: Formula, exponent: Formula): Formula => el("msup", [base, exponent]);
export const sub = (base: Formula, index: Formula): Formula => el("msub", [base, index]);
export const subsup = (base: Formula, index: Formula, exponent: Formula): Formula =>
  el("msubsup", [base, index, exponent]);
export const sqrt = (...children: Formula[]): Formula => el("msqrt", children);
export const under = (base: Formula, below: Formula): Formula => el("munder", [base, below]);
export const over = (base: Formula, above: Formula): Formula => el("mover", [base, above], { accent: "true" });
export const paren = (...children: Formula[]): Formula => row(mo("("), ...children, mo(")"));

const table = (rows: Formula[][]): Formula =>
  el(
    "mtable",
    rows.map((cells) =>
      el(
        "mtr",
        cells.map((cell) => el("mtd", [cell])),
      ),
    ),
  );

export const bmatrix = (rows: Formula[][]): Formula => row(mo("["), table(rows), mo("]"));
export const vmatrix = (rows: Formula[][]): Formula => row(mo("|"), table(rows), mo("|"));
