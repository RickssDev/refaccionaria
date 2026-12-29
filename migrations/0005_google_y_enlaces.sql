-- Migración 0005: entrar con Google y enlaces de los correos (spec 005, ADR 0011 y 0012). Expand (P8): la versión
-- anterior sigue funcionando, porque no usa la columna ni la tabla nuevas y sus valores de `scope` siguen admitidos.

-- Identificador de la persona en Google (`sub`). NULL: no entra con Google.
ALTER TABLE users ADD COLUMN google_sub TEXT;
CREATE UNIQUE INDEX users_google ON users (google_sub);

CREATE TABLE account_links (
  -- SHA-256 del token del correo o de la cookie; el token nunca se guarda.
  token_hash TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('recuperar', 'confirmar', 'google')),
  user_id TEXT NOT NULL REFERENCES users (id),
  -- Solo en una unión pendiente.
  google_sub TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  -- Uno nuevo sustituye al anterior.
  UNIQUE (user_id, kind),
  CHECK ((kind = 'google') = (google_sub IS NOT NULL))
);

-- SQLite no cambia un CHECK: la tabla se rehace con sus filas y sus índices.
CREATE TABLE auth_attempts_0005 (
  id TEXT PRIMARY KEY,
  scope TEXT NOT NULL CHECK (scope IN ('login_email', 'login_ip', 'signup_ip', 'password_user', 'google_ip', 'recover_ip', 'recover_email', 'confirm_user')),
  key_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);
INSERT INTO auth_attempts_0005 (id, scope, key_hash, created_at) SELECT id, scope, key_hash, created_at FROM auth_attempts;
DROP TABLE auth_attempts;
ALTER TABLE auth_attempts_0005 RENAME TO auth_attempts;
CREATE INDEX auth_attempts_key ON auth_attempts (scope, key_hash, created_at);
CREATE INDEX auth_attempts_created ON auth_attempts (created_at);
