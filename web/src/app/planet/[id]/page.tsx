"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { usePlanetDetail } from "@/hooks/usePlanetDetail";
import { usePlanets } from "@/hooks/usePlanets";
import { api } from "@/lib/api";
import { CaptureField } from "@/components/capture/CaptureField";
import type { Note } from "@/lib/types";

const CATEGORY_COLORS = [
  "#2FD9A8",
  "#8B5CF6",
  "#2FE0C9",
  "#E8934A",
  "#C89A5B",
  "#5B6FE8",
];

const CATEGORY_GRADIENTS: Record<string, string> = {
  "#2FD9A8":
    "radial-gradient(circle at 30% 26%, #8FF0D6, #2FD9A8 40%, #083b30 72%, #042018 100%)",
  "#8B5CF6":
    "radial-gradient(circle at 30% 26%, #C9BBFF, #8B5CF6 40%, #2a1a4a 72%, #140a28 100%)",
  "#2FE0C9":
    "radial-gradient(circle at 30% 26%, #9FF6EA, #2FE0C9 40%, #063b36 72%, #02201c 100%)",
  "#E8934A":
    "radial-gradient(circle at 30% 26%, #FBCB94, #E8934A 40%, #7a3410 72%, #3a1504 100%)",
  "#C89A5B":
    "radial-gradient(circle at 30% 26%, #F0DDB0, #C89A5B 40%, #3a2a10 72%, #1a1204 100%)",
  "#5B6FE8":
    "radial-gradient(circle at 30% 26%, #8FA0FF, #5B6FE8 40%, #1a1f4a 72%, #0a0e28 100%)",
};

function pickColor(id: string): string {
  const hash = id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return CATEGORY_COLORS[hash % CATEGORY_COLORS.length];
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Adesso";
  if (mins < 60) return `${mins} minuti fa`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} ore fa`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Ieri";
  if (days < 7) return `${days} giorni fa`;
  return new Date(dateStr).toLocaleDateString("it-IT", {
    day: "numeric",
    month: "short",
  });
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  const time = d.toLocaleTimeString("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (isToday) return `Oggi, ${time}`;
  return `${d.toLocaleDateString("it-IT", {
    day: "numeric",
    month: "long",
  })}, ${time}`;
}

export default function PlanetDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { planet, intents, notes, isLoading, mutateIntents, mutateNotes } =
    usePlanetDetail(id as string);
  const { planets } = usePlanets();
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [activeTab, setActiveTab] = useState<"note" | "intents">("note");
  const [editingIntentId, setEditingIntentId] = useState<string | null>(null);
  const [editingIntentText, setEditingIntentText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState("");
  const [moveItem, setMoveItem] = useState<{
    type: "note" | "intent";
    id: string;
  } | null>(null);

  useEffect(() => {
    function handler() {
      setActiveTab("intents");
    }
    window.addEventListener("planet-fab-click", handler);
    return () => window.removeEventListener("planet-fab-click", handler);
  }, []);

  async function handleProcessInput(text: string) {
    try {
      const result = await api.planets.processInput(id as string, text);
      if (result.type === "intent") mutateIntents();
      else if (result.type === "note") mutateNotes();
      else if (result.type === "ambiguous" && result.clarification) {
        alert(result.clarification);
      }
    } catch {
      alert("Errore nell'elaborazione del testo. Riprova.");
    }
  }

  async function handleDeleteIntent(intentId: string) {
    await api.intents.deleteIntent(intentId);
    mutateIntents();
  }

  function handleStartEdit(intent: { id: string; text: string }) {
    setEditingIntentId(intent.id);
    setEditingIntentText(intent.text);
  }

  async function handleSaveEdit(intentId: string) {
    if (!editingIntentText.trim()) return;
    await api.intents.updateIntent(intentId, editingIntentText.trim());
    setEditingIntentId(null);
    setEditingIntentText("");
    mutateIntents();
  }

  function handleCancelEdit() {
    setEditingIntentId(null);
    setEditingIntentText("");
  }

  async function handleDeleteNote(noteId: string) {
    await api.planets.deleteNote(id as string, noteId);
    if (selectedNote?.id === noteId) setSelectedNote(null);
    mutateNotes();
  }

  function handleStartEditNote(note: { id: string; text: string }) {
    setEditingNoteId(note.id);
    setEditingNoteText(note.text);
  }

  async function handleSaveEditNote(noteId: string) {
    if (!editingNoteText.trim()) return;
    await api.planets.updateNote(id as string, noteId, editingNoteText.trim());
    setEditingNoteId(null);
    setEditingNoteText("");
    if (selectedNote?.id === noteId) {
      setSelectedNote({ ...selectedNote, text: editingNoteText.trim() });
    }
    mutateNotes();
  }

  function handleCancelEditNote() {
    setEditingNoteId(null);
    setEditingNoteText("");
  }

  async function handleMove(targetPlanetId: string) {
    if (!moveItem) return;
    if (moveItem.type === "note") {
      await api.planets.moveNote(id as string, moveItem.id, targetPlanetId);
      mutateNotes();
    } else {
      await api.planets.moveIntent(id as string, moveItem.id, targetPlanetId);
      mutateIntents();
    }
    setMoveItem(null);
  }

  if (isLoading) {
    return (
      <main className="min-h-dvh bg-[#08080D] flex items-center justify-center">
        <div className="text-ink-mid animate-breathe text-4xl">◎</div>
      </main>
    );
  }

  if (!planet) {
    return (
      <main className="min-h-dvh bg-[#08080D] flex items-center justify-center flex-col gap-4">
        <div className="text-ink-low text-6xl">◈</div>
        <div className="text-ink-mid text-sm">Pianeta non trovato</div>
        <button
          onClick={() => router.push("/solar-system")}
          className="text-violet-mid text-xs font-semibold underline underline-offset-2"
        >
          Torna al sistema solare
        </button>
      </main>
    );
  }

  const planetColor = pickColor(planet.id);
  const gradient = CATEGORY_GRADIENTS[planetColor];
  const openIntents = intents.filter((i) => i.status === "open").length;

  // Note detail view
  if (selectedNote) {
    return (
      <main className="min-h-dvh bg-[#08080D] flex flex-col pb-28">
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <button
            onClick={() => setSelectedNote(null)}
            className="w-[34px] h-[34px] flex items-center justify-center text-ink-hi"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M15 19l-7-7 7-7"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <button
            onClick={() => {
              if (editingNoteId === selectedNote.id) {
                handleCancelEditNote();
              } else {
                handleStartEditNote(selectedNote);
              }
            }}
            className="w-[34px] h-[34px] flex items-center justify-center text-ink-low hover:text-violet-mid transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M15.232 5.232l3.536 3.536M9 11l8.5-8.5a2 2 0 112.828 2.828L11.828 14H9v-3z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <button
            onClick={() => handleDeleteNote(selectedNote.id)}
            className="w-[34px] h-[34px] flex items-center justify-center text-ink-low hover:text-red transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="px-5 pt-2 flex-1 flex flex-col">
          <div className="text-[19px] font-bold text-ink-hi mb-1.5">
            {selectedNote.title || "Nota"}
          </div>
          <div className="text-[12px] font-semibold text-violet-mid mb-4">
            {formatDate(selectedNote.created_at)}
          </div>
          {selectedNote.image_url && (
            <div className="mb-4 rounded-2xl overflow-hidden bg-card border border-line/10">
              <img
                src={selectedNote.image_url}
                alt=""
                className="w-full max-h-64 object-contain"
                loading="lazy"
              />
            </div>
          )}
          {editingNoteId === selectedNote.id ? (
            <>
              <textarea
                value={editingNoteText}
                onChange={(e) => setEditingNoteText(e.target.value)}
                className="flex-1 bg-card border border-line/20 rounded-14 px-4 py-3 text-[13px] leading-[1.65] text-[#D6D6E2] focus:outline-none focus:border-violet/30 resize-none"
                rows={10}
                autoFocus
              />
              <div className="flex gap-2 mt-3 justify-end">
                <button
                  onClick={() => handleSaveEditNote(selectedNote.id)}
                  className="text-sm font-semibold text-violet-mid"
                >
                  Salva
                </button>
                <button
                  onClick={() => handleCancelEditNote()}
                  className="text-sm text-ink-low"
                >
                  Annulla
                </button>
              </div>
            </>
          ) : (
            <div className="text-[13px] leading-[1.65] text-[#D6D6E2] whitespace-pre-wrap">
              {selectedNote.text}
            </div>
          )}
        </div>
      </main>
    );
  }

  // Main planet detail view
  const sortedNotes = [...notes].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return (
    <main className="min-h-dvh bg-[#08080D] flex flex-col pb-28">
      {/* Screen nav */}
      <div className="flex items-center justify-between px-5 pt-4 pb-2">
        <button
          onClick={() => router.back()}
          className="w-[34px] h-[34px] flex items-center justify-center text-ink-hi"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M15 19l-7-7 7-7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <div className="flex items-center gap-2">
          <div className="w-[34px] h-[34px] rounded-full bg-card-2 flex items-center justify-center text-ink-hi">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 5v14M5 12h14"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="w-[34px] h-[34px] rounded-full bg-card-2 flex items-center justify-center text-ink-hi">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="5" cy="12" r="1.6" fill="currentColor" />
              <circle cx="12" cy="12" r="1.6" fill="currentColor" />
              <circle cx="19" cy="12" r="1.6" fill="currentColor" />
            </svg>
          </div>
        </div>
      </div>

      {/* Title */}
      <div className="px-5 text-[19px] font-bold flex items-center gap-1.5">
        {planet.name}
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      {/* Planet hero */}
      <div className="flex flex-col items-center pt-3 pb-5">
        <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-green bg-[rgba(47,217,168,0.12)] px-3 py-1 rounded-full mb-4">
          <span className="w-1.5 h-1.5 rounded-full bg-green" />
          {planet.orbital_distance > 0.7 ? "In deriva" : "Orbita attiva"}
        </div>
        <div
          className="rounded-full"
          style={{
            width: 150,
            height: 150,
            background: gradient,
            boxShadow: `0 0 60px -6px ${planetColor}8c, inset -14px -14px 30px rgba(0,0,0,0.5)`,
          }}
        />
      </div>

      {/* Unified input */}
      <div className="px-5 mt-2 mb-1">
        <CaptureField
          onSubmit={handleProcessInput}
          placeholder="Scrivi un pensiero o una cosa da fare..."
        />
      </div>

      {/* Big tabs */}
      <div className="flex gap-2.5 px-5 mt-4 mb-3">
        <button
          onClick={() => setActiveTab("note")}
          className={`flex-1 rounded-2xl px-4 py-3.5 text-center transition-all duration-200 ${
            activeTab === "note"
              ? "bg-violet/12 shadow-[0_0_20px_-4px_rgba(139,92,246,0.2)]"
              : "bg-elevated"
          }`}
        >
          <div className="text-base font-bold text-white">Note</div>
          <div className="text-xs text-white/50 mt-0.5">{notes.length}</div>
        </button>
        <button
          onClick={() => setActiveTab("intents")}
          className={`flex-1 rounded-2xl px-4 py-3.5 text-center transition-all duration-200 ${
            activeTab === "intents"
              ? "bg-violet/12 shadow-[0_0_20px_-4px_rgba(139,92,246,0.2)]"
              : "bg-elevated"
          }`}
        >
          <div className="text-base font-bold text-white">Intents</div>
          <div className="text-xs text-white/50 mt-0.5">{openIntents}</div>
        </button>
      </div>

      {/* Tab content */}
      <div className="flex-1 px-5">
        {activeTab === "note" && (
          <>
            {sortedNotes.length === 0 && (
              <div className="text-xs text-ink-low py-8 text-center">
                Nessuna nota ancora. Crea la prima nota per questo pianeta.
              </div>
            )}
            {sortedNotes.map((note) => (
              <div
                key={note.id}
                className="flex items-center justify-between py-3.5 border-b border-line-soft last:border-none"
              >
                {editingNoteId === note.id ? (
                  <div className="flex-1 min-w-0 flex items-center gap-2 py-1">
                    <textarea
                      value={editingNoteText}
                      onChange={(e) => setEditingNoteText(e.target.value)}
                      className="flex-1 bg-card border border-line/20 rounded-9 px-3 py-2 text-[13.5px] text-ink-hi focus:outline-none focus:border-violet/30 resize-none"
                      rows={2}
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveEditNote(note.id)}
                      className="text-xs font-semibold text-violet-mid shrink-0"
                    >
                      Salva
                    </button>
                    <button
                      onClick={handleCancelEditNote}
                      className="text-xs text-ink-low shrink-0"
                    >
                      Annulla
                    </button>
                  </div>
                ) : (
                  <div
                    className="flex-1 min-w-0 cursor-pointer"
                    onClick={() => setSelectedNote(note)}
                  >
                    <div className="text-[13.5px] font-semibold text-ink-hi truncate">
                      {note.title || note.text.slice(0, 80)}
                    </div>
                    <div className="text-[11px] text-ink-low mt-0.5">
                      {timeAgo(note.created_at)}
                    </div>
                  </div>
                )}
                {editingNoteId !== note.id && (
                  <div className="flex items-center gap-1 shrink-0 ml-2">
                    <button
                      onClick={() => setMoveItem({ type: "note", id: note.id })}
                      className="text-ink-low hover:text-violet-mid transition-colors"
                    >
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M5 17l4 4 10-10"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                        <path
                          d="M19 8l-4-4"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                        <path
                          d="M9 21H5v-4"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleStartEditNote(note)}
                      className="text-ink-low hover:text-violet-mid transition-colors"
                    >
                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M15.232 5.232l3.536 3.536M9 11l8.5-8.5a2 2 0 112.828 2.828L11.828 14H9v-3z"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                    <button
                      onClick={() => handleDeleteNote(note.id)}
                      className="text-ink-low hover:text-red transition-colors"
                    >
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                      >
                        <path
                          d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </>
        )}
        {activeTab === "intents" && (
          <>
            {intents.filter((i) => i.status === "open").length === 0 && (
              <div className="text-xs text-ink-low py-6 text-center">
                Nessun intent attivo per questo pianeta.
              </div>
            )}

            {/* Intents grouped by date */}
            {(() => {
              const open = intents.filter((i) => i.status === "open");
              const withDate = open.filter((i) => i.event_date);
              const withoutDate = open.filter((i) => !i.event_date);

              const grouped: Record<string, typeof open> = {};
              for (const intent of withDate) {
                const d = intent.event_date!;
                if (!grouped[d]) grouped[d] = [];
                grouped[d].push(intent);
              }

              return (
                <>
                  {/* Intents with calendar date */}
                  {Object.entries(grouped)
                    .sort(([a], [b]) => a.localeCompare(b))
                    .map(([date, items]) => (
                      <div key={date}>
                        <div className="flex items-center gap-2 mt-4 mb-1">
                          <div className="text-[11px] font-semibold text-violet-mid uppercase tracking-wider">
                            {new Date(date + "T00:00:00").toLocaleDateString(
                              "it-IT",
                              {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                              },
                            )}
                          </div>
                          <div className="flex-1 h-px bg-line-soft" />
                        </div>
                        {items.map((intent) => (
                          <div
                            key={intent.id}
                            className="flex items-center gap-3 py-3 border-b border-line-soft last:border-none"
                          >
                            <div className="w-[34px] h-[34px] rounded-[9px] bg-violet/15 flex items-center justify-center text-violet-mid shrink-0">
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                              >
                                <rect
                                  x="4"
                                  y="4"
                                  width="16"
                                  height="16"
                                  rx="4"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                />
                                <path
                                  d="M8.5 12.5l2 2 5-5"
                                  stroke="currentColor"
                                  strokeWidth="1.8"
                                />
                              </svg>
                            </div>
                            {editingIntentId === intent.id ? (
                              <div className="flex-1 min-w-0 flex items-center gap-2">
                                <input
                                  type="text"
                                  value={editingIntentText}
                                  onChange={(e) =>
                                    setEditingIntentText(e.target.value)
                                  }
                                  className="flex-1 bg-card border border-line/20 rounded-9 px-3 py-2 text-[13.5px] text-ink-hi focus:outline-none focus:border-violet/30"
                                  autoFocus
                                />
                                <button
                                  onClick={() => handleSaveEdit(intent.id)}
                                  className="text-xs font-semibold text-violet-mid shrink-0"
                                >
                                  Salva
                                </button>
                                <button
                                  onClick={handleCancelEdit}
                                  className="text-xs text-ink-low shrink-0"
                                >
                                  Annulla
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex-1 min-w-0">
                                  <div className="text-[13.5px] font-semibold text-ink-hi">
                                    {intent.text}
                                  </div>
                                  <div className="text-[11px] text-ink-low mt-0.5">
                                    {intent.event_summary ||
                                      "Evento in calendario"}
                                  </div>
                                </div>
                                <button
                                  onClick={() =>
                                    setMoveItem({
                                      type: "intent",
                                      id: intent.id,
                                    })
                                  }
                                  className="shrink-0 text-ink-low hover:text-violet-mid transition-colors mr-1"
                                >
                                  <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                  >
                                    <path
                                      d="M5 17l4 4 10-10"
                                      stroke="currentColor"
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                    />
                                    <path
                                      d="M19 8l-4-4"
                                      stroke="currentColor"
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                    />
                                    <path
                                      d="M9 21H5v-4"
                                      stroke="currentColor"
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleStartEdit(intent)}
                                  className="shrink-0 text-ink-low hover:text-violet-mid transition-colors mr-1"
                                >
                                  <svg
                                    width="13"
                                    height="13"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                  >
                                    <path
                                      d="M15.232 5.232l3.536 3.536M9 11l8.5-8.5a2 2 0 112.828 2.828L11.828 14H9v-3z"
                                      stroke="currentColor"
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </button>
                                <button
                                  onClick={() => handleDeleteIntent(intent.id)}
                                  className="shrink-0 text-ink-low hover:text-red transition-colors"
                                >
                                  <svg
                                    width="14"
                                    height="14"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                  >
                                    <path
                                      d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                                      stroke="currentColor"
                                      strokeWidth="1.6"
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}

                  {/* Intents without date */}
                  {withoutDate.length > 0 && (
                    <div className="mt-2">
                      <div className="flex items-center gap-2 mb-1">
                        <div className="text-[11px] font-semibold text-ink-low uppercase tracking-wider">
                          Senza data
                        </div>
                        <div className="flex-1 h-px bg-line-soft" />
                      </div>
                      {withoutDate.map((intent) => (
                        <div
                          key={intent.id}
                          className="flex items-center gap-3 py-3 border-b border-line-soft last:border-none"
                        >
                          <div className="w-[34px] h-[34px] rounded-[9px] bg-elevated flex items-center justify-center text-ink-mid shrink-0">
                            <svg
                              width="14"
                              height="14"
                              viewBox="0 0 24 24"
                              fill="none"
                            >
                              <rect
                                x="4"
                                y="4"
                                width="16"
                                height="16"
                                rx="4"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                              <path
                                d="M8.5 12.5l2 2 5-5"
                                stroke="currentColor"
                                strokeWidth="1.8"
                              />
                            </svg>
                          </div>
                          {editingIntentId === intent.id ? (
                            <div className="flex-1 min-w-0 flex items-center gap-2">
                              <input
                                type="text"
                                value={editingIntentText}
                                onChange={(e) =>
                                  setEditingIntentText(e.target.value)
                                }
                                className="flex-1 bg-card border border-line/20 rounded-9 px-3 py-2 text-[13.5px] text-ink-hi focus:outline-none focus:border-violet/30"
                                autoFocus
                              />
                              <button
                                onClick={() => handleSaveEdit(intent.id)}
                                className="text-xs font-semibold text-violet-mid shrink-0"
                              >
                                Salva
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                className="text-xs text-ink-low shrink-0"
                              >
                                Annulla
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex-1 min-w-0">
                                <div className="text-[13.5px] font-semibold text-ink-hi">
                                  {intent.text}
                                </div>
                                <div className="text-[11px] text-ink-low mt-0.5">
                                  {intent.urgency === "oggi"
                                    ? "Oggi"
                                    : intent.urgency === "settimana"
                                      ? "Questa settimana"
                                      : "Senza scadenza"}
                                </div>
                              </div>
                              <button
                                onClick={() =>
                                  setMoveItem({ type: "intent", id: intent.id })
                                }
                                className="shrink-0 text-ink-low hover:text-violet-mid transition-colors mr-1"
                              >
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <path
                                    d="M5 17l4 4 10-10"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                  <path
                                    d="M19 8l-4-4"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                  <path
                                    d="M9 21H5v-4"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleStartEdit(intent)}
                                className="shrink-0 text-ink-low hover:text-violet-mid transition-colors mr-1"
                              >
                                <svg
                                  width="13"
                                  height="13"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <path
                                    d="M15.232 5.232l3.536 3.536M9 11l8.5-8.5a2 2 0 112.828 2.828L11.828 14H9v-3z"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteIntent(intent.id)}
                                className="shrink-0 text-ink-low hover:text-red transition-colors"
                              >
                                <svg
                                  width="14"
                                  height="14"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                >
                                  <path
                                    d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 002 2h8a2 2 0 002-2l1-12M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                </svg>
                              </button>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </>
        )}
      </div>

      {/* Planet picker modal */}
      {moveItem && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 backdrop-blur-sm pt-16"
          onClick={() => setMoveItem(null)}
        >
          <div
            className="w-full max-w-md bg-elevated border border-line/20 rounded-2xl px-5 pt-5 pb-8 mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-sm font-semibold text-ink-hi mb-3">
              Sposta in un altro pianeta
            </div>
            <div className="flex flex-col gap-1 max-h-60 overflow-y-auto">
              {planets
                .filter((p) => p.id !== id)
                .map((p) => {
                  const hash = p.id
                    .split("")
                    .reduce((a, c) => a + c.charCodeAt(0), 0);
                  const colors = [
                    "#2FD9A8",
                    "#8B5CF6",
                    "#2FE0C9",
                    "#E8934A",
                    "#C89A5B",
                    "#5B6FE8",
                  ];
                  const color = colors[hash % colors.length];
                  return (
                    <button
                      key={p.id}
                      onClick={() => handleMove(p.id)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-card transition-colors text-left"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-sm text-ink-hi">{p.name}</span>
                      <span className="text-xs text-ink-low ml-auto">
                        {p.mass ?? 0} note
                      </span>
                    </button>
                  );
                })}
              {planets.filter((p) => p.id !== id).length === 0 && (
                <div className="text-xs text-ink-low text-center py-4">
                  Nessun altro pianeta disponibile
                </div>
              )}
            </div>
            <button
              onClick={() => setMoveItem(null)}
              className="w-full mt-3 text-sm text-ink-low text-center py-2 hover:text-ink-hi transition-colors"
            >
              Annulla
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
