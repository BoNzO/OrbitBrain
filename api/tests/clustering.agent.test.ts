import { describe, it, expect, vi } from "vitest";
import {
  clusterNotes,
  detectMergeCandidate,
} from "../src/agents/clustering.agent.js";

const { mockCreate } = vi.hoisted(() => ({ mockCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: vi.fn(function () {
    return { chat: { completions: { create: mockCreate } } };
  }),
}));

const mockClusters = [
  {
    cluster_id: "c1",
    theme: "produttività lavoro",
    note_ids: ["n1", "n2", "n3"],
    representative_notes: ["nota lavoro"],
    coherence_score: 0.85,
  },
  {
    cluster_id: "c2",
    theme: "musica sperimentale",
    note_ids: ["n4", "n5"],
    representative_notes: ["nota musica"],
    coherence_score: 0.78,
  },
];

describe("ClusteringAgent", () => {
  it("clusters notes into thematic groups", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        { message: { content: JSON.stringify({ clusters: mockClusters }) } },
      ],
    } as any);

    const notes = [
      { id: "n1", text: "riunione con il team domani mattina" },
      { id: "n2", text: "completare il report Q3" },
      { id: "n3", text: "agenda settimanale lavoro" },
      { id: "n4", text: "esperimenti con sintetizzatore modulare" },
      { id: "n5", text: "idee per la composizione ambient" },
    ];

    const clusters = await clusterNotes(notes);
    expect(clusters.length).toBeGreaterThan(0);
    expect(clusters[0].theme).toBeDefined();
    expect(clusters[0].note_ids.length).toBeGreaterThan(0);
  });

  it("detects merge candidate when planets are semantically close", async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [
        {
          message: {
            content: JSON.stringify({
              should_merge: true,
              reason: "Stesso tema",
              similarity: 0.82,
            }),
          },
        },
      ],
    } as any);

    const result = await detectMergeCandidate(
      {
        id: "p1",
        name: "Creatività",
        notes: ["idea artistica", "progetto creativo"],
      },
      {
        id: "p2",
        name: "Arte",
        notes: ["dipinto nuovo", "installazione artistica"],
      },
    );
    expect(result.should_merge).toBe(true);
    expect(result.similarity).toBeGreaterThan(0.7);
  });
});
