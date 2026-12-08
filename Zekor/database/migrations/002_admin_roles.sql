ALTER TABLE users
  ADD COLUMN IF NOT EXISTS admin_role TEXT NOT NULL DEFAULT 'member';

ALTER TABLE users
  DROP CONSTRAINT IF EXISTS users_admin_role_check;

ALTER TABLE users
  ADD CONSTRAINT users_admin_role_check
  CHECK (admin_role IN ('member', 'admin', 'super_admin'));

UPDATE users
SET admin_role = 'admin'
WHERE is_admin = TRUE AND admin_role = 'member';

CREATE INDEX IF NOT EXISTS users_admin_role_idx ON users (admin_role);
