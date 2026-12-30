/**
 * Typesets the plain text held in an equation slot without changing its textContent,
 * so editing, caret offsets and export keep working on the exact same characters.
 */
const SVG_NS = "http://www.w3.org/2000/svg";

const PATTERN =
  /(√\([^()]*(?:\([^()]*\)[^()]*)*\))|((?<![A-Za-z])(?:arcsin|arccos|arctan|sin|cos|tan|sen|tg|log|ln|exp|lim|det|max|min|adj)(?![A-Za-z]))|((?<=\d\s)(?:kg|Hz|Wb|Pa|m|s|N|J|W|V|A|C|K|T|F|H|Ω)(?:[·/](?:kg|m|s|C|A)(?:⁻?[¹²³])?)*(?![A-Za-z]))/g;

export function createRadical(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 10 20");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", "eq-radical");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M0.5 12.5 L2.5 11.5 L5.5 19.5 L10 0.5");
  svg.append(path);
  return svg;
}

function span(className: string, text: string): HTMLSpanElement {
  const element = document.createElement("span");
  element.className = className;
  element.textContent = text;
  return element;
}

export function typesetSlot(element: HTMLElement, text: string): void {
  const nodes: Node[] = [];
  let cursor = 0;
  for (const match of text.matchAll(PATTERN)) {
    if (match.index > cursor) nodes.push(document.createTextNode(text.slice(cursor, match.index)));
    const [whole, radical] = match;
    if (radical) {
      const root = span("eq-sqrt", "");
      const body = span("eq-sqrt-body", "");
      body.append(span("eq-hidden", "("), document.createTextNode(whole.slice(2, -1)), span("eq-hidden", ")"));
      root.append(createRadical(), span("eq-hidden", "√"), body);
      nodes.push(root);
    } else {
      nodes.push(span("eq-upright", whole));
    }
    cursor = match.index + whole.length;
  }
  if (cursor < text.length) nodes.push(document.createTextNode(text.slice(cursor)));
  element.replaceChildren(...nodes);
}
