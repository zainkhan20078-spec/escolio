import { afterEach, describe, expect, it, vi } from "vitest";
import { removeLegacySearchConfig } from "../storage/legacySearchConfig";

describe("removeLegacySearchConfig", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("removes the stored search key and engine id, and nothing else", async () => {
    const remove = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("chrome", { storage: { local: { remove } } });

    await removeLegacySearchConfig();

    expect(remove).toHaveBeenCalledExactlyOnceWith("googleProgrammableSearchConfigV1");
  });
});
