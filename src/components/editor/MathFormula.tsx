import { createElement, type ReactNode } from "react";
import type { Formula } from "./formula";

function renderNode(node: Formula, key: number): ReactNode {
  if (typeof node === "string") return node;
  return createElement(node.tag, { key, ...node.attrs }, ...node.children.map(renderNode));
}

/** Decorative MathML; the surrounding button supplies the accessible name. */
export function MathFormula({ value }: { value: Formula }) {
  return createElement("math", { className: "formula", "aria-hidden": true }, renderNode(value, 0));
}
