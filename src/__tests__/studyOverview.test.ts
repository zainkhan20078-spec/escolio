import { describe, expect, it } from "vitest";
import { createFractionNode } from "../components/MathAST";
import { countSubjectWords } from "../components/StudyOverview";

const mathDocument = (blocks: unknown[]) => JSON.stringify({ version: 1, blocks });

describe("countSubjectWords", () => {
  it("counts words in plain text subjects", () => {
    expect(countSubjectWords("lengua", "  El árbol,\n\nel río. ")).toBe(4);
    expect(countSubjectWords("custom", "")).toBe(0);
  });

  it("counts readable math content, not the serialized JSON", () => {
    const raw = mathDocument([{ id: "t", type: "text", text: "La derivada de la función" }]);
    expect(countSubjectWords("math", raw)).toBe(5);
    expect(countSubjectWords("physics", raw)).toBe(5);
  });

  it("counts an untouched equation as nothing", () => {
    const raw = mathDocument([
      { id: "t", type: "text", text: "" },
      { id: "e", type: "equation", nodes: [createFractionNode()] },
    ]);
    expect(countSubjectWords("math", raw)).toBe(0);
  });
});
