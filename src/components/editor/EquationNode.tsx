import type { KeyboardEvent, ReactNode } from "react";
import { X } from "lucide-react";
import type { MathNode, MathSlot } from "../MathAST";
import { EditableSlot, PrintedSlot } from "./EditableSlot";
import { mo } from "./formula";
import { MathFormula } from "./MathFormula";
import { formatMatrixText, parseMatrixText, type MatrixText } from "./matrixText";

export interface SlotBinding {
  register: (slotId: string, element: HTMLSpanElement | null) => void;
  onText: (node: MathNode, slotKey: string, text: string) => void;
  onFocus: (node: MathNode, slotKey: string, slotId: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLSpanElement>, node: MathNode, slotKey: string) => void;
}

interface EquationNodeProps {
  node: MathNode;
  preview: boolean;
  removable: boolean;
  binding: SlotBinding;
  onRemove: () => void;
}

/** Stretched parenthesis, radical-style: scales with whatever it encloses. */
function Paren({ side }: { side: "left" | "right" }) {
  return (
    <svg className="eq-paren" viewBox="0 0 6 20" preserveAspectRatio="none" aria-hidden="true">
      <path d={side === "left" ? "M5 0.5 C0.5 5 0.5 15 5 19.5" : "M1 0.5 C5.5 5 5.5 15 1 19.5"} />
    </svg>
  );
}

/** As a large MathML operator this uses the font's display-size glyph, so its stroke matches the text. */
const INTEGRAL = mo("∫", { largeop: "true", stretchy: "false" });

const SLOT_LABELS: Record<string, string> = {
  value: "Expression",
  numerator: "Numerator",
  denominator: "Denominator",
  expression: "Expression",
  variable: "Variable",
  symbol: "Vector symbol",
  approach: "Limit approaches",
  lowerBound: "Lower bound",
  upperBound: "Upper bound",
  integrand: "Integrand",
  base: "Base",
  exponent: "Exponent",
  index: "Subscript",
  radicand: "Under the root",
};

export function EquationNode({ node, preview, removable, binding, onRemove }: EquationNodeProps) {
  const slot = (key: string, value: MathSlot): ReactNode =>
    preview ? (
      <PrintedSlot key={value.id} text={value.text} />
    ) : (
      <EditableSlot
        key={value.id}
        text={value.text}
        label={SLOT_LABELS[key] ?? key}
        register={(element) => binding.register(value.id, element)}
        onText={(text) => binding.onText(node, key, text)}
        onFocus={() => binding.onFocus(node, key, value.id)}
        onKeyDown={(event) => binding.onKeyDown(event, node, key)}
      />
    );

  const matrix = (value: MathSlot, parsed: MatrixText) => (
    <span className={`eq-matrix eq-matrix--${parsed.kind}`}>
      <span className="eq-matrix-grid" style={{ gridTemplateColumns: `repeat(${parsed.rows[0].length}, auto)` }}>
        {parsed.rows.flatMap((cells, rowIndex) =>
          cells.map((cell, columnIndex) => {
            // The first cell keeps the slot id so insertion can focus it.
            const id = rowIndex + columnIndex === 0 ? value.id : `${value.id}:${rowIndex}:${columnIndex}`;
            if (preview) return <PrintedSlot key={id} text={cell} />;
            return (
              <EditableSlot
                key={id}
                text={cell}
                label={`Row ${rowIndex + 1}, column ${columnIndex + 1}`}
                register={(element) => binding.register(id, element)}
                onFocus={() => binding.onFocus(node, "value", id)}
                onKeyDown={(event) => binding.onKeyDown(event, node, "cell")}
                onText={(text) => {
                  const rows = parsed.rows.map((line) => [...line]);
                  rows[rowIndex][columnIndex] = text;
                  binding.onText(node, "value", formatMatrixText({ ...parsed, rows }));
                }}
              />
            );
          }),
        )}
      </span>
    </span>
  );

  let body: ReactNode;
  switch (node.type) {
    case "atom": {
      const parsed = parseMatrixText(node.value.text);
      body = parsed ? matrix(node.value, parsed) : slot("value", node.value);
      break;
    }
    case "fraction":
      body = (
        <span className="eq-fraction">
          <span className="eq-numerator">{slot("numerator", node.numerator)}</span>
          <span className="eq-denominator">{slot("denominator", node.denominator)}</span>
        </span>
      );
      break;
    case "derivative":
      body = (
        <>
          <span className="eq-fraction">
            <span className="eq-numerator">
              <span className="eq-fixed">d</span>
            </span>
            <span className="eq-denominator">
              <span className="eq-fixed">d</span>
              {slot("variable", node.variable)}
            </span>
          </span>
          <span className="eq-fenced">
            <Paren side="left" />
            {slot("expression", node.expression)}
            <Paren side="right" />
          </span>
        </>
      );
      break;
    case "vector":
      body = <span className="eq-vector">{slot("symbol", node.symbol)}</span>;
      break;
    case "limit":
      body = (
        <>
          <span className="eq-limit">
            <span className="eq-fixed eq-limit-word">lim</span>
            <span className="eq-limit-approach">{slot("approach", node.approach)}</span>
          </span>
          {slot("expression", node.expression)}
        </>
      );
      break;
    case "integral":
      body = (
        <>
          <span className="eq-integral">
            <span className="eq-integral-sign">
              <MathFormula value={INTEGRAL} />
            </span>
            <span className="eq-bounds">
              {slot("lowerBound", node.lowerBound)}
              {slot("upperBound", node.upperBound)}
            </span>
          </span>
          {slot("integrand", node.integrand)}
          {slot("variable", node.variable)}
        </>
      );
      break;
    case "power":
      body = (
        <span className="eq-scripted">
          {slot("base", node.base)}
          <span className="eq-sup">{slot("exponent", node.exponent)}</span>
        </span>
      );
      break;
    case "subscript":
      body = (
        <span className="eq-scripted">
          {slot("base", node.base)}
          <span className="eq-sub">{slot("index", node.index)}</span>
        </span>
      );
      break;
    case "root":
      body = (
        <span className="eq-root">
          <svg className="eq-radical" viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0.5 12.5 L2.5 11.5 L5.5 19.5 L10 0.5" />
          </svg>
          <span className="eq-radicand">{slot("radicand", node.radicand)}</span>
        </span>
      );
      break;
    default:
      body = (
        <span className="eq-fenced">
          <Paren side="left" />
          {slot("expression", node.expression)}
          <Paren side="right" />
        </span>
      );
  }

  return (
    <span className={`eq-node eq-node--${node.type}`}>
      {body}
      {!preview && removable && (
        <button
          type="button"
          className="eq-node-delete"
          aria-label="Delete this structure"
          title="Delete this structure"
          onClick={onRemove}
        >
          <X size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
      )}
    </span>
  );
}
