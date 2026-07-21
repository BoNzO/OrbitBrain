import { describe, it, expect, vi } from "vitest";
import { generateInsights } from "../src/agents/reasoning.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

describe("ReasoningAgent", () => {
  it("generates insights from cognitive model", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              insights: [
                {
                  type: "connection",
                  title: "Connessione stoicismo-lavoro",
                  body: "Hai scritto di filosofia stoica e resilienza lavorativa — stessa idea.",
                },
                {
                  type: "abandoned",
                  title: "Progetto abbandonato",
                  body: "Hai scritto di questo progetto 6 mesi fa con molta energia. Non ne hai più scritto.",
                },
              ],
            }),
          },
        },
      ],
    } as any);

    const model = {
      planets: [
        { id: "p1", name: "Filosofia", note_count: 12 },
        { id: "p2", name: "Lavoro", note_count: 34 },
      ],
      recent_notes: ["nota su stoicismo", "nota su resilienza lavoro"],
      total_notes: 46,
    };
    const insights = await generateInsights(model);
    expect(insights.length).toBeGreaterThan(0);
    expect(insights[0].type).toBeDefined();
    expect(insights[0].body).toBeDefined();
  });
});
