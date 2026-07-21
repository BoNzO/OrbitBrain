import { renderHook, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useTwoFingerRotation } from "@/hooks/useTwoFingerRotation";

describe("useTwoFingerRotation", () => {
  it("initializes with zero rotation", () => {
    const { result } = renderHook(() => useTwoFingerRotation());
    expect(result.current.rotation).toBe(0);
    expect(result.current.isActive).toBe(false);
  });

  it("exposes handlers for touch events", () => {
    const { result } = renderHook(() => useTwoFingerRotation());
    expect(result.current.handlers.onTouchStart).toBeTypeOf("function");
    expect(result.current.handlers.onTouchMove).toBeTypeOf("function");
    expect(result.current.handlers.onTouchEnd).toBeTypeOf("function");
  });

  it("resets rotation on release", () => {
    const { result } = renderHook(() => useTwoFingerRotation());
    act(() => result.current.reset());
    expect(result.current.rotation).toBe(0);
    expect(result.current.isActive).toBe(false);
  });
});
