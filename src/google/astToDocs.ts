import type { JsonValue } from "../storage/db";
import type { EquationBlock, MathDocument, MathNode } from "../components/MathAST";

export interface DocsTranslationResult {
  textToAppend: string;
  usedEquationFallback: boolean;
}

function asObject(value: unknown): Record<string, JsonValue> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return value as Record<string, JsonValue>;
}

function safeString(value: JsonValue | undefined): string {
  return typeof value === "string" ? value : "";
}

export function renderMathNodeAsText(node: MathNode): string {
  if (node.type === "atom") {
    return node.value.text;
  }

  if (node.type === "fraction") {
    return `(${node.numerator.text})/(${node.denominator.text})`;
  }

  if (node.type === "derivative") {
    return `d/d${node.variable.text}(${node.expression.text})`;
  }

  if (node.type === "vector") {
    return `vector(${node.symbol.text})`;
  }

  if (node.type === "limit") {
    return `lim_{${node.approach.text}} ${node.expression.text}`;
  }

  if (node.type === "integral") {
    return `integral_{${node.lowerBound.text}}^{${node.upperBound.text}} ${node.integrand.text} ${node.variable.text}`;
  }

  if (node.type === "power") {
    return `(${node.base.text})^(${node.exponent.text})`;
  }

  if (node.type === "subscript") {
    return `${node.base.text}_{${node.index.text}}`;
  }

  if (node.type === "root") {
    return `sqrt(${node.radicand.text})`;
  }

  return `(${node.expression.text})`;
}

function renderEquationBlock(block: EquationBlock): string {
  return block.nodes.map((node) => renderMathNodeAsText(node)).join(" ");
}

function parseMathDocument(serialized: string): MathDocument | null {
  if (!serialized.trim()) {
    return null;
  }

  try {
    const parsed = JSON.parse(serialized) as MathDocument;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.blocks)) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export function convertMathAstToPlainText(serializedMathAst: string): { text: string; usedFallback: boolean } {
  const parsed = parseMathDocument(serializedMathAst);

  if (!parsed) {
    return {
      text: serializedMathAst,
      usedFallback: false,
    };
  }

  const lines: string[] = [];
  for (const block of parsed.blocks) {
    if (block.type === "text") {
      lines.push(block.text);
      continue;
    }

    lines.push(`[Equation] ${renderEquationBlock(block)}`);
  }

  return {
    text: lines.join("\n"),
    usedFallback: true,
  };
}

const DEFAULT_SECTIONS = [
  { id: "math", name: "Math" },
  { id: "physics", name: "Physics" },
  { id: "lengua", name: "Lengua" },
  { id: "aiChat", name: "AI Assistant" },
];

/**
 * The text of a notebook's Google Doc: one section per subject with notes, in the order given.
 * Content without a listed subject still gets a section, so nothing is left out silently.
 */
export function translateNotebookPayloadToDocText(
  payload: unknown,
  subjects: Array<{ id: string; name: string }> = [],
): DocsTranslationResult {
  const content = asObject(payload) ?? {};
  const names = new Map(
    [...subjects, ...DEFAULT_SECTIONS.filter(({ id }) => !subjects.some((s) => s.id === id))].map(({ id, name }) => [
      id,
      name,
    ]),
  );
  for (const id of Object.keys(content)) {
    if (!names.has(id)) names.set(id, "Other notes");
  }

  let usedEquationFallback = false;
  const sections: string[] = [];
  for (const [id, name] of names) {
    // Equation documents become readable text; anything else passes through unchanged.
    const { text, usedFallback } = convertMathAstToPlainText(safeString(content[id]));
    if (!text.trim()) continue;
    usedEquationFallback ||= usedFallback;
    sections.push(`${name}\n${text.trim()}`);
  }

  return { textToAppend: sections.length > 0 ? `${sections.join("\n\n")}\n` : "", usedEquationFallback };
}
