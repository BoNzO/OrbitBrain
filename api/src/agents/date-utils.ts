export function today(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function parseDateFromText(text: string): string | null {
  const lower = text.toLowerCase();

  // 1. Specific relative dates (highest priority)
  if (lower.includes("domani")) return addDays(today(), 1);
  if (lower.includes("dopodomani")) return addDays(today(), 2);

  // 2. Weekday names — these override generic "oggi" because they're more specific
  const weekDays: Record<string, number> = {
    luned: 1,
    lun: 1,
    marted: 2,
    mar: 2,
    mercoled: 3,
    mer: 3,
    gioved: 4,
    gio: 4,
    venerd: 5,
    ven: 5,
    sabato: 6,
    sab: 6,
    domenica: 0,
    dom: 0,
  };
  let hasWeekday = false;
  for (const [name, target] of Object.entries(weekDays)) {
    if (lower.includes(name)) {
      hasWeekday = true;
      const currentDay = new Date().getDay();
      let diff = target - currentDay;
      if (diff <= 0) diff += 7;
      return addDays(today(), diff);
    }
  }

  // 3. Generic "oggi" / "stasera" — only if no weekday was found
  if (
    lower.includes("oggi") ||
    lower.includes("stasera") ||
    lower.includes("tra poco")
  )
    return today();

  // 4. Week-level references
  if (lower.includes("settimana prossima"))
    return addDays(today(), 7 - new Date().getDay() + 1);
  if (lower.includes("questa settimana"))
    return addDays(today(), 6 - new Date().getDay());

  // 5. ISO dates and Italian dates
  const dateMatch = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (dateMatch) return dateMatch[0];

  const italianDate = text.match(
    /(\d{1,2})\s*(gennaio|febbraio|marzo|aprile|maggio|giugno|luglio|agosto|settembre|ottobre|novembre|dicembre)/i,
  );
  if (italianDate) {
    const months: Record<string, string> = {
      gennaio: "01",
      febbraio: "02",
      marzo: "03",
      aprile: "04",
      maggio: "05",
      giugno: "06",
      luglio: "07",
      agosto: "08",
      settembre: "09",
      ottobre: "10",
      novembre: "11",
      dicembre: "12",
    };
    return `${today().slice(0, 4)}-${months[italianDate[2].toLowerCase()]}-${italianDate[1].padStart(2, "0")}`;
  }
  return null;
}
