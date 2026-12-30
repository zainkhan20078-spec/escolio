import { createElement, type ReactNode } from "react";

// A small, safe subset of Markdown for AI answers. Everything becomes React elements, so markup in
// an answer is shown as text and never interpreted.
const INLINE =
  /(`[^`\n]+`)|(\$(?!\s)[^$\n]+?(?<!\s)\$(?!\d))|(\*\*(?!\s)[^\n]+?(?<!\s)\*\*)|((?<![\w*])\*(?![\s*])[^*\n]+?(?<![\s*])\*(?![\w*]))|((?<!\w)_(?!\s)[^_\n]+?(?<!\s)_(?!\w))/;
const LIST_ITEM = /^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/;
const HEADING = /^#{1,6}\s+(.*)$/;
const FENCE = /^\s*```/;

/** Only raises and lowers ^ and _; other LaTeX stays as written. */
function math(source: string): ReactNode[] {
  return source.split(/([\^_](?:\{[^{}]*\}|[A-Za-z0-9]))/).map((part, index) => {
    if (index % 2 === 0) return part;
    return createElement(part[0] === "^" ? "sup" : "sub", { key: index }, part.slice(1).replace(/^\{|\}$/g, ""));
  });
}

function inline(text: string): ReactNode[] {
  // With capture groups, split() yields: text, then one slot per group, then text again.
  const parts = text.split(new RegExp(INLINE, "g"));
  const nodes: ReactNode[] = [];
  for (let at = 0; at < parts.length; at += 6) {
    nodes.push(parts[at]);
    const [code, formula, bold, star, underscore] = parts.slice(at + 1, at + 6);
    const emphasis = star ?? underscore;
    if (code) nodes.push(<code key={at}>{code.slice(1, -1)}</code>);
    if (formula) {
      nodes.push(
        <span key={at} className="answer-math">
          {math(formula.slice(1, -1))}
        </span>,
      );
    }
    if (bold) nodes.push(<strong key={at}>{inline(bold.slice(2, -2))}</strong>);
    if (emphasis) nodes.push(<em key={at}>{inline(emphasis.slice(1, -1))}</em>);
  }
  return nodes;
}

function blocks(source: string): ReactNode[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const out: ReactNode[] = [];
  let paragraph: string[] = [];

  const endParagraph = () => {
    if (paragraph.length) out.push(<p key={out.length}>{inline(paragraph.join("\n"))}</p>);
    paragraph = [];
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const heading = line.match(HEADING);
    const item = line.match(LIST_ITEM);

    if (FENCE.test(line)) {
      endParagraph();
      const code: string[] = [];
      for (index += 1; index < lines.length && !FENCE.test(lines[index]); index += 1) code.push(lines[index]);
      out.push(
        <pre key={out.length}>
          <code>{code.join("\n")}</code>
        </pre>,
      );
    } else if (heading) {
      endParagraph();
      out.push(<h3 key={out.length}>{inline(heading[1])}</h3>);
    } else if (item) {
      endParagraph();
      const ordered = item[2] !== undefined;
      const items = [item[3]];
      while (index + 1 < lines.length) {
        const next = lines[index + 1].match(LIST_ITEM);
        if (next && (next[2] !== undefined) === ordered) items.push(next[3]);
        else if (!next && /^\s{2,}\S/.test(lines[index + 1])) items[items.length - 1] += `\n${lines[index + 1].trim()}`;
        else break;
        index += 1;
      }
      out.push(
        createElement(
          ordered ? "ol" : "ul",
          { key: out.length, start: ordered ? Number(item[2]) : undefined },
          items.map((text, position) => <li key={position}>{inline(text)}</li>),
        ),
      );
    } else if (line.trim() === "") {
      endParagraph();
    } else {
      paragraph.push(line);
    }
  }
  endParagraph();
  return out;
}

export function AnswerText({ text }: { text: string }) {
  return <div className="answer-text">{blocks(text)}</div>;
}
