-- Service accounts (such as the metrics simulator) are not people,
-- so they must not be offered as incident assignees.
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_service_account BOOLEAN NOT NULL DEFAULT false;