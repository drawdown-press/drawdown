-- Drawdown Color Log — D1 schema (v1)
-- Apply with:  npx wrangler d1 execute drawdown-colorlog --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS entries (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  shop_id               INTEGER NOT NULL DEFAULT 1,
  created               TEXT    NOT NULL,            -- ISO-8601 UTC
  job_name              TEXT,
  job_number            TEXT,
  client                TEXT,
  material              TEXT    NOT NULL,            -- substrate
  ink_set               TEXT,
  target_mode           TEXT,                         -- 'pantone' | 'cmyk' | 'lab'
  target_pantone        TEXT,
  target_cmyk           TEXT,                         -- 'C,M,Y,K'
  target_lab            TEXT,                         -- 'L,a,b' (enables color-proximity recall)
  correction            TEXT,                         -- Drawdown's suggested adjustment
  achieved_de           REAL,                         -- final measured delta-E
  operator              TEXT,                         -- initials stamp
  press                 TEXT,
  note                  TEXT,
  measurement_condition TEXT                          -- M0 | M1 | M2
);

-- recall axis A: client + material
CREATE INDEX IF NOT EXISTS idx_entries_client_material ON entries(shop_id, client, material);
-- recall axis B: material (color-proximity ranking is computed in the worker)
CREATE INDEX IF NOT EXISTS idx_entries_material ON entries(shop_id, material);
-- general recency
CREATE INDEX IF NOT EXISTS idx_entries_created ON entries(shop_id, created);
