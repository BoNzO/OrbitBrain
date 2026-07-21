import { randomUUID } from "crypto";
import { XMLParser } from "fast-xml-parser";
import { getDb } from "../db/client.js";
import type { ImportSession, ImportSource, ParsedNote } from "../types.js";

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  cdataPropName: "__cdata",
  isArray: (name) => name === "note" || name === "tag",
});

function stripEnNoteXml(cdata: string): string {
  return cdata
    .replace(/<\?xml[^>]*\?>/g, "")
    .replace(/<!DOCTYPE[^>]*>/g, "")
    .replace(/<en-note[^>]*>/g, "")
    .replace(/<\/en-note>/g, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|li|h[1-6])[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&quot;/g, '"')
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n")
    .trim();
}

export function parseEnex(xml: string): ParsedNote[] {
  try {
    const parsed = xmlParser.parse(xml);
    const enExport = parsed["en-export"] ?? parsed;
    const rawNotes = Array.isArray(enExport.note)
      ? enExport.note
      : enExport.note
        ? [enExport.note]
        : [];

    return rawNotes
      .map((n: Record<string, unknown>) => {
        const cdataContent =
          (n.content as Record<string, unknown>)?.__cdata ??
          (typeof n.content === "string" ? n.content : "");

        const text = stripEnNoteXml(cdataContent as string);
        if (!text || text.length < 3) return null;

        const rawDate = n.created as string | undefined;
        const isoDate = rawDate
          ? rawDate.replace(
              /(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/,
              "$1-$2-$3T$4:$5:$6Z",
            )
          : null;

        const tags = Array.isArray(n.tag)
          ? n.tag.map(String)
          : n.tag
            ? [String(n.tag)]
            : [];

        return {
          text,
          title: (n.title as string) ?? null,
          original_date: isoDate,
          original_tags: tags,
          source: "apple_notes" as const,
        } satisfies ParsedNote;
      })
      .filter(Boolean) as ParsedNote[];
  } catch (err) {
    throw new Error(`Failed to parse .enex: ${err}`);
  }
}

export function parseHtml(html: string): ParsedNote[] {
  const text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(p|div|h[1-6])[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join("\n")
    .trim();

  if (!text) return [];
  return [
    {
      text,
      title: null,
      original_date: null,
      original_tags: [],
      source: "apple_notes" as const,
    },
  ];
}

export function parseTxt(txt: string): ParsedNote[] {
  const blocks = txt
    .split(/\n(?:---|===|\*\*\*)\n|\n{3,}/)
    .map((b) => b.trim())
    .filter((b) => b.length > 10);

  if (blocks.length <= 1) {
    return [
      {
        text: txt.trim(),
        title: null,
        original_date: null,
        original_tags: [],
        source: "manual" as const,
      },
    ];
  }

  return blocks.map((b) => ({
    text: b,
    title: b.split("\n")[0].slice(0, 80) || null,
    original_date: null,
    original_tags: [],
    source: "manual" as const,
  }));
}

export function createImportSession(source: ImportSource): ImportSession {
  const db = getDb();
  const id = randomUUID();
  db.prepare(
    `
    INSERT INTO import_sessions (id, source, status)
    VALUES (?, ?, 'pending')
  `,
  ).run(id, source);
  return getImportSession(id)!;
}

export function getImportSession(id: string): ImportSession | null {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM import_sessions WHERE id = ?")
    .get(id) as Record<string, unknown> | null;
  if (!row) return null;
  return {
    ...row,
    proposed_planets: JSON.parse((row.proposed_planets as string) ?? "[]"),
  } as ImportSession;
}

export function addParsedNotes(
  sessionId: string,
  notes: ParsedNote[],
): void {
  const db = getDb();
  const insert = db.prepare(`
    INSERT INTO notes (id, text, title, source, import_session_id, original_date, original_tags)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((ns: ParsedNote[]) => {
    for (const n of ns) {
      insert.run(
        randomUUID(),
        n.text,
        n.title,
        n.source,
        sessionId,
        n.original_date,
        JSON.stringify(n.original_tags),
      );
    }
  });

  insertMany(notes);

  db.prepare(
    `
    UPDATE import_sessions
    SET total_notes = total_notes + ?,
        status = 'parsing',
        updated_at = datetime('now')
    WHERE id = ?
  `,
  ).run(notes.length, sessionId);
}

export function updateImportStatus(
  sessionId: string,
  status: ImportSession["status"],
  extra?: Partial<ImportSession>,
): void {
  const db = getDb();
  const fields = ["status = ?"];
  const values: unknown[] = [status];

  if (extra?.proposed_planets !== undefined) {
    fields.push("proposed_planets = ?");
    values.push(JSON.stringify(extra.proposed_planets));
  }
  if (extra?.planets_created !== undefined) {
    fields.push("planets_created = ?");
    values.push(extra.planets_created);
  }
  if (extra?.processed_notes !== undefined) {
    fields.push("processed_notes = ?");
    values.push(extra.processed_notes);
  }
  if (status === "done" || status === "error") {
    fields.push("completed_at = datetime('now')");
  }
  if (extra?.error_message !== undefined) {
    fields.push("error_message = ?");
    values.push(extra.error_message);
  }

  values.push(sessionId);
  db.prepare(
    `UPDATE import_sessions SET ${fields.join(", ")} WHERE id = ?`,
  ).run(...values);
}
