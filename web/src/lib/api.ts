const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

async function fetchApi<T>(path: string, options?: RequestInit): Promise<T> {
  const token = await (window as any).Clerk?.session?.getToken();
  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  if (options?.body) {
    headers["Content-Type"] = "application/json";
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...headers,
      ...(options?.headers as Record<string, string>),
    },
  });
  if (res.status === 401) {
    window.location.href = "/sign-in";
    throw new Error("Unauthorized");
  }
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}

export const api = {
  planets: {
    list: () => fetchApi<import("./types").Planet[]>("/planets"),
    proposed: () => fetchApi<import("./types").Planet[]>("/planets/proposed"),
    get: (id: string) => fetchApi<import("./types").Planet>(`/planets/${id}`),
    create: (name: string) =>
      fetchApi<import("./types").Planet>("/planets", {
        method: "POST",
        body: JSON.stringify({ name }),
      }),
    confirm: (id: string) =>
      fetchApi(`/planets/${id}/confirm`, { method: "POST" }),
    delete: (id: string) =>
      fetchApi(`/planets/${id}`, { method: "DELETE", body: "{}" }),
    intents: (id: string) =>
      fetchApi<import("./types").Intent[]>(`/planets/${id}/intents`),
    createIntent: (
      planetId: string,
      text: string,
      options?: { urgency?: string; event_date?: string },
    ) =>
      fetchApi(`/planets/${planetId}/intents`, {
        method: "POST",
        body: JSON.stringify({
          text,
          urgency: options?.urgency,
          event_date: options?.event_date,
        }),
      }),
    notes: (id: string) =>
      fetchApi<import("./types").Note[]>(`/planets/${id}/notes`),
    moveIntent: (planetId: string, intentId: string, targetPlanetId: string) =>
      fetchApi(`/planets/${planetId}/intents/${intentId}/move`, {
        method: "PATCH",
        body: JSON.stringify({ planet_id: targetPlanetId }),
      }),
    moveNote: (planetId: string, noteId: string, targetPlanetId: string) =>
      fetchApi(`/planets/${planetId}/notes/${noteId}/move`, {
        method: "PATCH",
        body: JSON.stringify({ planet_id: targetPlanetId }),
      }),
    updateNote: (planetId: string, noteId: string, text: string) =>
      fetchApi(`/planets/${planetId}/notes/${noteId}`, {
        method: "PATCH",
        body: JSON.stringify({ text }),
      }),
    deleteNote: (planetId: string, noteId: string) =>
      fetchApi(`/planets/${planetId}/notes/${noteId}`, {
        method: "DELETE",
        body: "{}",
      }),
    portaOggi: (id: string) =>
      fetchApi(`/planets/${id}/porta-oggi`, { method: "POST" }),
    processInput: (planetId: string, text: string) =>
      fetchApi<{
        type: "intent" | "note" | "ambiguous";
        id?: string;
        clarification?: string;
      }>(`/planets/${planetId}/process-input`, {
        method: "POST",
        body: JSON.stringify({ text }),
      }),
  },
  surface: {
    today: () => fetchApi<import("./types").DailySurface>("/surface/today"),
    generate: () =>
      fetchApi<import("./types").DailySurface>("/surface/generate", {
        method: "POST",
      }),
    snooze: (intentId: string) =>
      fetchApi(`/surface/intents/${intentId}/snooze`, { method: "POST" }),
    complete: (intentId: string) =>
      fetchApi(`/surface/intents/${intentId}/complete`, { method: "POST" }),
    feedback: (surfaceId: string, feedback: string) =>
      fetchApi(`/surface/${surfaceId}/feedback`, {
        method: "POST",
        body: JSON.stringify({ feedback }),
      }),
  },
  captures: {
    create: (data: { rawText: string; source: string }) =>
      fetchApi("/captures", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    createFromUrl: (url: string, title?: string) =>
      fetchApi("/captures/url", {
        method: "POST",
        body: JSON.stringify({ url, title }),
      }),
    createFromImage: (data: {
      imageBase64: string;
      mimeType: string;
      source: string;
    }) =>
      fetchApi("/captures/image", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },
  import: {
    start: (content: string, source: string) =>
      fetchApi<{ session_id: string; total_notes: number }>("/import", {
        method: "POST",
        body: JSON.stringify({ content, source }),
      }),
    status: (id: string) =>
      fetchApi<import("./types").ImportSession>(`/import/${id}`),
    confirm: (id: string, confirmed: string[], rejected: string[]) =>
      fetchApi(`/import/${id}/confirm`, {
        method: "POST",
        body: JSON.stringify({
          confirmed_planet_ids: confirmed,
          rejected_planet_ids: rejected,
        }),
      }),
  },
  etere: {
    search: (query: string, options?: { limit?: number; planet_id?: string }) =>
      fetchApi<{
        results: import("./types").EtereSearchResult[];
        count: number;
      }>("/etere/search", {
        method: "POST",
        body: JSON.stringify({
          query,
          limit: options?.limit ?? 10,
          planet_id: options?.planet_id,
        }),
      }),
  },
  engine: {
    status: () => fetchApi("/engine/status"),
    run: () => fetchApi("/engine/run", { method: "POST" }),
    mergeProposals: () =>
      fetchApi<import("./types").PlanetMergeProposal[]>(
        "/planets/proposals/merge",
      ),
    splitProposals: () =>
      fetchApi<import("./types").PlanetSplitProposal[]>(
        "/planets/proposals/split",
      ),
    acceptMerge: (id: string) =>
      fetchApi(`/planets/proposals/merge/${id}/accept`, { method: "POST" }),
    rejectMerge: (id: string) =>
      fetchApi(`/planets/proposals/merge/${id}/reject`, { method: "POST" }),
    acceptSplit: (id: string) =>
      fetchApi(`/planets/proposals/split/${id}/accept`, { method: "POST" }),
    rejectSplit: (id: string) =>
      fetchApi(`/planets/proposals/split/${id}/reject`, { method: "POST" }),
  },
  intents: {
    listAll: () =>
      fetchApi<(import("./types").Intent & { planet_name: string })[]>(
        "/intents",
      ),
    deleteIntent: (id: string) =>
      fetchApi(`/intents/${id}`, { method: "DELETE", body: "{}" }),
    updateIntent: (id: string, text: string) =>
      fetchApi(`/intents/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ text }),
      }),
  },
  insights: {
    list: () => fetchApi<import("./types").Insight[]>("/insights"),
    markSeen: (id: string) =>
      fetchApi(`/insights/${id}/seen`, { method: "POST" }),
  },
};
