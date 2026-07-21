import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useClipboardCapture } from "@/hooks/useClipboardCapture";

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    captures: {
      create: vi
        .fn()
        .mockResolvedValue({ needsClarification: false, planet: null }),
    },
  },
}));

vi.mock("@/lib/api", () => ({ api: mockApi }));

describe("useClipboardCapture", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, "clipboard", {
      value: {
        readText: vi
          .fn()
          .mockResolvedValue("Testo importante da ricordare con molte parole"),
      },
      writable: true,
    });
  });

  it("should read clipboard and detect valuable content", async () => {
    const { result } = renderHook(() => useClipboardCapture());
    await act(async () => {
      await result.current.checkClipboard();
    });
    expect(result.current.pendingText).toBeTruthy();
  });

  it("should ignore short clipboard content", async () => {
    Object.defineProperty(navigator, "clipboard", {
      value: { readText: vi.fn().mockResolvedValue("ciao") },
      writable: true,
    });
    const { result } = renderHook(() => useClipboardCapture());
    await act(async () => {
      await result.current.checkClipboard();
    });
    expect(result.current.pendingText).toBeNull();
  });

  it("should capture pending text on confirm", async () => {
    const { result } = renderHook(() => useClipboardCapture());
    await act(async () => {
      await result.current.checkClipboard();
    });
    await act(async () => {
      await result.current.confirmCapture();
    });
    expect(mockApi.captures.create).toHaveBeenCalled();
    expect(result.current.pendingText).toBeNull();
  });
});
