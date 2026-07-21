import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { initDb, closeDb, getDb } from "../src/db/client.js";
import {
  parseEnex,
  parseTxt,
  createImportSession,
  addParsedNotes,
} from "../src/services/import.service.js";

describe("ImportService", () => {
  beforeEach(() => initDb(":memory:"));
  afterEach(() => closeDb());

  it("parses Apple Notes .enex format", () => {
    const enexXml = `<?xml version="1.0"?>
<en-export>
  <note>
    <title>Idee sul progetto</title>
    <content><![CDATA[<?xml version="1.0"?><!DOCTYPE en-note SYSTEM><en-note><p>Dobbiamo ripensare l'architettura</p></en-note>]]></content>
    <created>20240315T143022Z</created>
    <tag>lavoro</tag>
  </note>
  <note>
    <title>Lista della spesa</title>
    <content><![CDATA[<?xml version="1.0"?><!DOCTYPE en-note SYSTEM><en-note><p>Latte, pane, pasta</p></en-note>]]></content>
    <created>20240316T090000Z</created>
  </note>
</en-export>`;

    const notes = parseEnex(enexXml);
    expect(notes).toHaveLength(2);
    expect(notes[0].title).toBe("Idee sul progetto");
    expect(notes[0].text).toContain("architettura");
    expect(notes[0].original_tags).toContain("lavoro");
    expect(notes[1].title).toBe("Lista della spesa");
  });

  it("parses plain text file with separator", () => {
    const txt = `Prima nota
Su più righe

---

Seconda nota
Anche questa su più righe`;
    const notes = parseTxt(txt);
    expect(notes.length).toBeGreaterThanOrEqual(2);
    expect(notes[0].text).toContain("Prima nota");
  });

  it("creates an import session", () => {
    const session = createImportSession("apple_notes_enex");
    expect(session.id).toBeDefined();
    expect(session.status).toBe("pending");
  });

  it("adds parsed notes to database", () => {
    const db = getDb();
    const session = createImportSession("txt");
    const parsed = [
      {
        text: "Nota uno",
        title: "Uno",
        original_date: null,
        original_tags: [],
        source: "apple_notes" as const,
      },
      {
        text: "Nota due",
        title: "Due",
        original_date: null,
        original_tags: [],
        source: "apple_notes" as const,
      },
    ];
    addParsedNotes(session.id, parsed);
    const notes = db
      .prepare("SELECT * FROM notes WHERE import_session_id = ?")
      .all(session.id);
    expect(notes).toHaveLength(2);
  });
});
