import { renderHook, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useEclipseMode } from "@/hooks/useEclipseMode";

describe("useEclipseMode", () => {
  it("starts inactive", () => {
    const { result } = renderHook(() => useEclipseMode());
    expect(result.current.isActive).toBe(false);
    expect(result.current.eclipsedPlanetId).toBeNull();
  });

  it("activates for a specific planet", () => {
    const { result } = renderHook(() => useEclipseMode());
    act(() => result.current.activate("planet-123"));
    expect(result.current.isActive).toBe(true);
    expect(result.current.eclipsedPlanetId).toBe("planet-123");
  });

  it("deactivates on exit", () => {
    const { result } = renderHook(() => useEclipseMode());
    act(() => result.current.activate("planet-123"));
    act(() => result.current.exit());
    expect(result.current.isActive).toBe(false);
    expect(result.current.eclipsedPlanetId).toBeNull();
  });

  it("toggles off if same planet activated twice", () => {
    const { result } = renderHook(() => useEclipseMode());
    act(() => result.current.activate("planet-123"));
    act(() => result.current.activate("planet-123"));
    expect(result.current.isActive).toBe(false);
  });
});
