import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { PlanetPinchSplit } from "@/components/planet/PlanetPinchSplit";

HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({
  drawImage: vi.fn(),
  clearRect: vi.fn(),
});

const mockPlanet = {
  id: "p1",
  name: "Velthar",
  stage: "SISTEMA" as const,
  orbital_distance: 0.1,
  mass: 45,
  confirmed: true,
  genome: {
    visual_dna: {
      palette: {
        glow: "#a0c0ff",
        primary: "#1a3a8e",
        accent: "#5a8aff",
      },
      planet_type: "gaseous",
      ring_system: true,
      moon_count: 2,
    },
  },
  stage_sprites: {},
  last_note_at: null,
  created_at: new Date().toISOString(),
};

describe("PlanetPinchSplit", () => {
  it("renders without crashing", () => {
    const { container } = render(
      <PlanetPinchSplit planet={mockPlanet} onSplit={vi.fn()} />,
    );
    expect(container.firstChild).toBeDefined();
  });

  it("does not trigger split without 3 second hold", () => {
    const onSplit = vi.fn();
    render(<PlanetPinchSplit planet={mockPlanet} onSplit={onSplit} />);
    expect(onSplit).not.toHaveBeenCalled();
  });
});
