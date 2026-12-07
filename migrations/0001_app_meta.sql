-- Migración 0001: metadatos de la aplicación.
-- La salud la usa para comprobar que la base está migrada. No guarda datos personales.
CREATE TABLE app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
