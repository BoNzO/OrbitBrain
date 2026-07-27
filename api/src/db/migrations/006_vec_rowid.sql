-- Columns to store vec0 rowid mapping
ALTER TABLE notes ADD COLUMN vec_rowid INTEGER;
ALTER TABLE intents ADD COLUMN vec_rowid INTEGER;
