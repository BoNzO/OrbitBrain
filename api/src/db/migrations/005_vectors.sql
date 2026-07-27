-- Virtual tables for vector search via sqlite-vec
CREATE VIRTUAL TABLE IF NOT EXISTS notes_vec USING vec0(
  embedding FLOAT[384]
);

CREATE VIRTUAL TABLE IF NOT EXISTS intents_vec USING vec0(
  embedding FLOAT[384]
);
