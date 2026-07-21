import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useEtereSearch } from "@/hooks/useEtereSearch";

vi.mock("@/lib/api", () => ({
  api: {
    etere: {
      search: vi.fn().mockResolvedValue({
        results: [
          {
            capture_id: "n1",
            planet_id: "p1",
            planet_name: "Velthar",
            content: "nota filosofica",
            source: "apple_notes",
            similarity: 0.88,
            created_at: new Date().toISOString(),
          },
        ],
        count: 1,
      }),
    },
  },
}));

describe("useEtereSearch", () => {
  it("searches and returns results", async () => {
    const { result } = renderHook(() => useEtereSearch());
    await act(async () => {
      await result.current.search("filosofia");
    });
    expect(result.current.results).toHaveLength(1);
    expect(result.current.results[0].planet_name).toBe("Velthar");
  });

  it("resets on reset()", async () => {
    const { result } = renderHook(() => useEtereSearch());
    await act(async () => {
      await result.current.search("test");
      result.current.reset();
    });
    expect(result.current.results).toHaveLength(0);
    expect(result.current.query).toBe("");
  });
});
