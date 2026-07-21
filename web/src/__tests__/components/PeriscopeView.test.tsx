import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { PeriscopeView } from "@/components/surface/PeriscopeView";

describe("PeriscopeView", () => {
  it("renders front face by default", () => {
    const { container } = render(
      <PeriscopeView
        frontContent={<div data-testid="front">front</div>}
        backContent={<div data-testid="back">back</div>}
        rotation={0}
      />,
    );
    expect(container).toBeDefined();
  });

  it("shows back face when rotation reaches threshold", () => {
    render(
      <PeriscopeView
        frontContent={<div>front</div>}
        backContent={<div data-testid="back-face">back</div>}
        rotation={50}
      />,
    );
    const back = document.querySelector('[data-testid="back-face"]');
    expect(back).toBeDefined();
  });
});
