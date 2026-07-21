import { describe, it, expect, vi } from "vitest";
import { interpretCapture } from "../src/agents/interpretation.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));

vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

describe("interpretCapture", () => {
  it("classifies a clear intent", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              type: "intent",
              content: "Chiamare il dentista",
              urgency: "settimana",
              planet_hint: "salute",
              needs_clarification: false,
            }),
          },
        },
      ],
    } as any);
    const result = await interpretCapture("devo chiamare il dentista", []);
    expect(result.type).toBe("intent");
    expect(result.needs_clarification).toBe(false);
  });
});
