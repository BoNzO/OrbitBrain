import { describe, it, expect, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { usePlanetDetail } from "@/hooks/usePlanetDetail";

vi.mock("@/lib/api", () => ({
  api: {
    planets: {
      get: vi.fn().mockResolvedValue({
        id: "p1",
        name: "Velthar",
        stage: "PIANETA",
        orbital_distance: 0.2,
        mass: 15,
        confirmed: true,
        genome: null,
        stage_sprites: {},
        last_note_at: null,
        created_at: new Date().toISOString(),
      }),
      intents: vi.fn().mockResolvedValue([
        {
          id: "i1",
          planet_id: "p1",
          text: "Task aperto",
          status: "open",
          urgency: "oggi",
          snooze_until: null,
          created_at: new Date().toISOString(),
        },
      ]),
      notes: vi.fn().mockResolvedValue([
        {
          id: "n1",
          planet_id: "p1",
          text: "Una nota",
          title: null,
          source: "capture",
          original_date: null,
          created_at: new Date().toISOString(),
        },
      ]),
    },
    surface: {
      complete: vi.fn().mockResolvedValue({}),
      snooze: vi.fn().mockResolvedValue({}),
    },
  },
}));

describe("usePlanetDetail", () => {
  it("loads planet, intents, and notes", async () => {
    const { result } = renderHook(() => usePlanetDetail("p1"));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.planet?.name).toBe("Velthar");
    expect(result.current.intents).toHaveLength(1);
    expect(result.current.notes).toHaveLength(1);
  });

  it("exposes complete and snooze actions", () => {
    const { result } = renderHook(() => usePlanetDetail("p1"));
    expect(result.current.completeIntent).toBeTypeOf("function");
    expect(result.current.snoozeIntent).toBeTypeOf("function");
  });
});
