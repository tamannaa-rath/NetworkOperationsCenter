-- When the incident was assigned. The assign endpoint sets it,
-- but 005_create_incidents.sql never created the column.
ALTER TABLE incidents
  ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMPTZ;
