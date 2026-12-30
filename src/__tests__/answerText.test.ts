import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnswerText } from "../components/AnswerText";

const render = (text: string) =>
  renderToStaticMarkup(createElement(AnswerText, { text })).replace(/^<div class="answer-text">|<\/div>$/g, "");

describe("AnswerText", () => {
  it("renders paragraphs and keeps single line breaks", () => {
    expect(render("One\ntwo\n\nThree")).toBe("<p>One\ntwo</p><p>Three</p>");
  });

  it("renders bold, italic, inline code and headings", () => {
    expect(render("## Step\n**big** *slanted* _also_ `x * 2`")).toBe(
      "<h3>Step</h3><p><strong>big</strong> <em>slanted</em> <em>also</em> <code>x * 2</code></p>",
    );
  });

  it("renders lists and keeps the number a list starts at", () => {
    expect(render("- a\n- b")).toBe("<ul><li>a</li><li>b</li></ul>");
    expect(render("3. c\n4. d")).toBe('<ol start="3"><li>c</li><li>d</li></ol>');
  });

  it("raises powers inside dollar signs", () => {
    expect(render("so $x^2 + a_{10}$")).toBe(
      '<p>so <span class="answer-math">x<sup>2</sup> + a<sub>10</sub></span></p>',
    );
  });

  it("leaves arithmetic, prices and identifiers alone", () => {
    const text = "2 * 3 * 4 costs $5 and $10, see my_file_name";
    expect(render(text)).toBe(`<p>${text}</p>`);
  });

  it("shows markup as text", () => {
    expect(render('<img src=x onerror="alert(1)">')).toBe("<p>&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>");
  });
});
