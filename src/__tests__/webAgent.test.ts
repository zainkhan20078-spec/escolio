import { describe, expect, it } from "vitest";
import { parseActionLines } from "../agent/webAgent";

describe("parseActionLines", () => {
  it("reads quoted and unquoted click targets without the quotes", () => {
    expect(
      parseActionLines("CLICK \"Send\"\nCLICK 'Next page'\nCLICK Continue").map((action) => action.targetHint),
    ).toEqual(["Send", "Next page", "Continue"]);
  });

  it("marks destructive clicks so they need approval in every mode", () => {
    expect(parseActionLines('CLICK "Delete account"')[0].destructive).toBe(true);
  });

  it("reads typing targets and values", () => {
    expect(parseActionLines('TYPE into "Search" text="derivadas"')[0]).toMatchObject({
      type: "type",
      targetHint: "Search",
      value: "derivadas",
    });
  });
});
