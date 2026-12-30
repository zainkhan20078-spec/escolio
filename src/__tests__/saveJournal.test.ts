// @vitest-environment jsdom
import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  JOURNAL_KEY,
  addToJournal,
  clearJournal,
  readJournal,
  recoverJournal,
  removeFromJournal,
  writeNote,
} from "../hooks/saveJournal";
import { db } from "../storage/db";
import { resetDb } from "./helpers/resetDb";

const entry = (notebookId: number, text: string, timestamp: number) => ({
  notebookId,
  content: { math: text },
  timestamp,
});

const noteText = async (notebookId: number) => (await db.notes.where("notebookId").equals(notebookId).first())?.content;

describe("save journal", () => {
  beforeEach(async () => {
    localStorage.clear();
    await resetDb();
    // Keeps the sync queue from trying to reach Google Docs.
    Object.defineProperty(window.navigator, "onLine", { value: false, configurable: true });
  });

  it("keeps one entry per notebook", () => {
    addToJournal([entry(1, "a", 1), entry(2, "b", 1)]);
    addToJournal([entry(1, "c", 2)]);
    expect(readJournal()).toEqual([entry(2, "b", 1), entry(1, "c", 2)]);
  });

  it("keeps a newer change when an older save commits", () => {
    addToJournal([entry(1, "newer", 5)]);
    removeFromJournal(1, 4);
    expect(readJournal()).toHaveLength(1);
    removeFromJournal(1, 5);
    expect(readJournal()).toHaveLength(0);
  });

  it("survives broken data and a full quota without throwing", () => {
    localStorage.setItem(JOURNAL_KEY, "{not json");
    expect(readJournal()).toEqual([]);
    localStorage.setItem(JOURNAL_KEY, JSON.stringify([{ notebookId: "1" }, entry(1, "ok", 1)]));
    expect(readJournal()).toEqual([entry(1, "ok", 1)]);

    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    expect(() => addToJournal([entry(2, "x", 1)])).not.toThrow();
    expect(() => clearJournal()).not.toThrow();
  });

  it("applies a newer entry, queues it for sync and clears it", async () => {
    await db.notes.add({ notebookId: 1, content: { math: "old" }, lastEdited: 10 });
    addToJournal([entry(1, "typed just before closing", 20)]);
    await recoverJournal(new Set([1]));
    expect(await noteText(1)).toEqual({ math: "typed just before closing" });
    expect(await db.syncQueue.count()).toBe(1);
    expect(readJournal()).toEqual([]);
  });

  it("creates the note when the first save never committed", async () => {
    addToJournal([entry(3, "first line", 1)]);
    await recoverJournal(new Set([3]));
    expect(await noteText(3)).toEqual({ math: "first line" });
  });

  it("ignores stale entries and deleted notebooks", async () => {
    await db.notes.add({ notebookId: 1, content: { math: "current" }, lastEdited: 30 });
    addToJournal([entry(1, "stale", 20), entry(9, "deleted", 99)]);
    await recoverJournal(new Set([1]));
    expect(await noteText(1)).toEqual({ math: "current" });
    expect(await noteText(9)).toBeUndefined();
    expect(readJournal()).toEqual([]);
  });

  it("stamps the note with the time of the change", async () => {
    await writeNote(entry(1, "a", 1234));
    expect((await db.notes.toArray())[0].lastEdited).toBe(1234);
  });
});
