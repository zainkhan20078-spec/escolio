import { frac, mi, mn, mo, mu, over, row, sqrt, sub, sup, type Formula } from "./formula";

/** The maths shown on each structure button, keyed by action id. */
export const ACTION_GLYPHS: Record<string, Formula> = {
  frac: frac(mi("a"), mi("b")),
  power: sup(mi("x"), mi("n")),
  root: sqrt(mi("x")),
  subscript: sub(mi("x"), mi("n")),
  group: row(mo("("), mo("\u2009"), mo(")")),
  vec: over(mi("v"), mo("→", { stretchy: "false" })),
  der: frac(mu("d"), row(mu("d"), mi("x"))),
  lim: mu("lim"),
  integral: mo("∫", { largeop: "false", stretchy: "false" }),
  "math-fraction": frac(mi("a"), mi("b")),
  "math-derivative": frac(mu("d"), row(mu("d"), mi("x"))),
  "math-vector": over(mi("v"), mo("→", { stretchy: "false" })),
  "math-limit": mu("lim"),
  "physics-integral": mo("∫", { largeop: "false", stretchy: "false" }),
  "unit-ms2": row(mu("m"), mo("/", { lspace: "0", rspace: "0" }), sup(mu("s"), mn("2"))),
  "physics-ohm": mu("Ω"),
};
