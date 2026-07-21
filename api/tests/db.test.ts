import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { initDb, getDb, closeDb } from "../src/db/client.js";

describe("Database", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("creates all tables", () => {
    const db = getDb();
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type='table'")
      .all() as { name: string }[];
    const names = tables.map((t) => t.name);
    expect(names).toContain("planets");
    expect(names).toContain("notes");
    expect(names).toContain("captures");
    expect(names).toContain("intents");
    expect(names).toContain("import_sessions");
    expect(names).toContain("daily_surfaces");
  });
});
