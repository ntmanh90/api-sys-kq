-- =========================
-- 11) SEED DEFAULT SYS USER
-- =========================
-- IMPORTANT:
-- - Replace email + password_hash before running in production.
-- - password_hash must be a real hash (bcrypt/scrypt). Do NOT store plain password.

-- pass: Admin@123456
INSERT OR IGNORE INTO sys_users (id, email, password_hash, role, status, created_at, updated_at)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'sysadmin@khachquen.vn',
  '$2a$10$bBwsg6ovkjd.NGevJpQ8pOVueuM9D3cQEA9HF1npgjeLCgJrbXmBC',
  'sys_admin',
  'active',
  '2026-03-04T00:00:00Z',
  '2026-03-04T00:00:00Z'
);