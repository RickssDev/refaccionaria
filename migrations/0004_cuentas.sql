-- Migración 0004: cuentas, sesiones, límites y auditoría (spec 004, ADR 0009). Solo crea tablas (expand, P8).
-- Las contraseñas y los tokens de sesión solo se guardan como hash. Fechas en ISO 8601, UTC.

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE CHECK (email = lower(trim(email))),
  name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'empleado', 'cliente')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  -- NULL: cuenta solo de Google (spec 005).
  password_hash TEXT,
  must_change_password INTEGER NOT NULL DEFAULT 0 CHECK (must_change_password IN (0, 1)),
  -- Solo con contraseña temporal.
  temp_expires_at TEXT,
  -- NULL: correo sin confirmar (spec 005).
  email_verified_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE sessions (
  -- SHA-256 del token de la cookie.
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id),
  created_at TEXT NOT NULL,
  last_seen_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

-- Correos y conexiones van como hash con sal, nunca legibles.
CREATE TABLE auth_attempts (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('login_email', 'login_ip', 'signup_ip', 'password_user')),
  key_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE auth_blocks (
  scope TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  blocked_until TEXT NOT NULL,
  PRIMARY KEY (scope, key_hash)
);

-- `request_id` y `actor_id` son NULL cuando actúa un script de instalación.
CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  request_id TEXT,
  actor_id TEXT,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT NOT NULL,
  before_json TEXT,
  after_json TEXT,
  result TEXT NOT NULL CHECK (result IN ('hecho', 'rechazado'))
);

CREATE TRIGGER audit_events_no_update
BEFORE UPDATE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events es de solo anexar');
END;

CREATE TRIGGER audit_events_no_delete
BEFORE DELETE ON audit_events
BEGIN
  SELECT RAISE(ABORT, 'audit_events es de solo anexar');
END;

-- `INSERT OR REPLACE` borra la fila anterior sin pasar por el trigger de borrado.
CREATE TRIGGER audit_events_no_replace
BEFORE INSERT ON audit_events
WHEN EXISTS (SELECT 1 FROM audit_events WHERE id = NEW.id)
BEGIN
  SELECT RAISE(ABORT, 'audit_events es de solo anexar');
END;

CREATE INDEX sessions_user ON sessions (user_id);
CREATE INDEX sessions_expires ON sessions (expires_at);
CREATE INDEX auth_attempts_key ON auth_attempts (scope, key_hash, created_at);
CREATE INDEX auth_attempts_created ON auth_attempts (created_at);
CREATE INDEX audit_events_resource ON audit_events (resource_type, resource_id, created_at);

-- Sal de los límites: distinta en cada base, no es un secreto de la aplicación.
INSERT INTO app_meta (key, value) VALUES ('throttle_salt', lower(hex(randomblob(32))));
