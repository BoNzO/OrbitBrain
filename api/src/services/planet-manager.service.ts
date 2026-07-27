import { getDb } from "../db/client.js";
import { createPlanet } from "./planet.service.js";
import type { PlanetMergeProposal, PlanetSplitProposal } from "../types.js";
import { randomUUID } from "crypto";

function rowToMerge(r: Record<string, unknown>): PlanetMergeProposal {
  return r as unknown as PlanetMergeProposal;
}

export function getMergeProposals(): PlanetMergeProposal[] {
  return getDb()
    .prepare(
      "SELECT * FROM planet_merge_proposals WHERE status = 'pending' ORDER BY similarity_score DESC",
    )
    .all()
    .map((r) => rowToMerge(r as Record<string, unknown>));
}

export function getSplitProposals(): PlanetSplitProposal[] {
  const rows = getDb()
    .prepare("SELECT * FROM planet_split_proposals WHERE status = 'pending'")
    .all() as Record<string, unknown>[];
  return rows.map(
    (r) =>
      ({
        ...r,
        cluster_a: JSON.parse(r.cluster_a as string),
        cluster_b: JSON.parse(r.cluster_b as string),
      }) as PlanetSplitProposal,
  );
}

export function acceptMerge(proposalId: string): void {
  const db = getDb();
  const proposal = db
    .prepare("SELECT * FROM planet_merge_proposals WHERE id = ?")
    .get(proposalId) as PlanetMergeProposal | null;
  if (!proposal) throw new Error("Proposal not found");

  db.prepare("UPDATE notes SET planet_id = ? WHERE planet_id = ?").run(
    proposal.planet_a_id,
    proposal.planet_b_id,
  );
  db.prepare("UPDATE intents SET planet_id = ? WHERE planet_id = ?").run(
    proposal.planet_a_id,
    proposal.planet_b_id,
  );

  db.prepare(
    "UPDATE planets SET confirmed = 0, updated_at = datetime('now') WHERE id = ?",
  ).run(proposal.planet_b_id);

  db.prepare(
    "UPDATE planet_merge_proposals SET status = 'accepted' WHERE id = ?",
  ).run(proposalId);
  console.log(
    `[PlanetManager] Merged planet ${proposal.planet_b_id} → ${proposal.planet_a_id}`,
  );
}

export function rejectMerge(proposalId: string): void {
  getDb()
    .prepare(
      "UPDATE planet_merge_proposals SET status = 'rejected' WHERE id = ?",
    )
    .run(proposalId);
}

export function acceptSplit(proposalId: string): void {
  const db = getDb();
  const proposal = db
    .prepare("SELECT * FROM planet_split_proposals WHERE id = ?")
    .get(proposalId) as Record<string, unknown> | null;
  if (!proposal) throw new Error("Proposal not found");

  const clusterA = JSON.parse(proposal.cluster_a as string) as {
    name: string;
    note_ids: string[];
  };
  const clusterB = JSON.parse(proposal.cluster_b as string) as {
    name: string;
    note_ids: string[];
  };

  const newPlanet = createPlanet(clusterB.name, true);

  for (const noteId of clusterB.note_ids) {
    db.prepare("UPDATE notes SET planet_id = ? WHERE id = ?").run(
      newPlanet.id,
      noteId,
    );
  }

  db.prepare(
    "UPDATE planet_split_proposals SET status = 'accepted' WHERE id = ?",
  ).run(proposalId);
  console.log(
    `[PlanetManager] Split planet ${proposal.planet_id} — new planet: ${newPlanet.name}`,
  );
}

export function rejectSplit(proposalId: string): void {
  getDb()
    .prepare(
      "UPDATE planet_split_proposals SET status = 'rejected' WHERE id = ?",
    )
    .run(proposalId);
}
