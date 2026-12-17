-- Migración 0002: catálogo de productos (spec 003). Solo crea tablas (expand).
-- Dinero en centavos enteros (P11). Existencias solo por movimientos, que no se modifican ni se borran (P12).
-- Identificadores UUID v7 en texto. `cost_cents` existe para el panel; ninguna consulta pública lo lee.

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  title TEXT NOT NULL,
  drawing TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE moto_brands (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL
);

CREATE TABLE moto_models (
  id TEXT PRIMARY KEY,
  brand_id TEXT NOT NULL REFERENCES moto_brands (id),
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  year_from INTEGER NOT NULL,
  year_to INTEGER NOT NULL,
  UNIQUE (brand_id, slug),
  CHECK (year_from <= year_to)
);

CREATE TABLE products (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  name_key TEXT NOT NULL,
  part_number TEXT NOT NULL,
  part_key TEXT NOT NULL,
  part_brand TEXT,
  category_id TEXT NOT NULL REFERENCES categories (id),
  price_cents INTEGER NOT NULL CHECK (typeof(price_cents) = 'integer' AND price_cents >= 0),
  cost_cents INTEGER CHECK (cost_cents IS NULL OR (typeof(cost_cents) = 'integer' AND cost_cents >= 0)),
  description TEXT,
  image_path TEXT,
  image_alt TEXT,
  is_universal INTEGER NOT NULL DEFAULT 0 CHECK (is_universal IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE product_compat (
  product_id TEXT NOT NULL REFERENCES products (id),
  model_id TEXT NOT NULL REFERENCES moto_models (id),
  year_from INTEGER NOT NULL,
  year_to INTEGER NOT NULL,
  PRIMARY KEY (product_id, model_id, year_from),
  CHECK (year_from <= year_to)
);

CREATE TABLE inventory_movements (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES products (id),
  kind TEXT NOT NULL CHECK (kind IN ('entrada', 'venta', 'cancelacion', 'devolucion', 'ajuste')),
  quantity INTEGER NOT NULL CHECK (
    typeof(quantity) = 'integer' AND (
      (kind IN ('entrada', 'devolucion', 'cancelacion') AND quantity > 0)
      OR (kind = 'venta' AND quantity < 0)
      OR (kind = 'ajuste' AND quantity <> 0)
    )
  ),
  reason TEXT,
  is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
  created_at TEXT NOT NULL
);

CREATE TRIGGER inventory_movements_no_update
BEFORE UPDATE ON inventory_movements
BEGIN
  SELECT RAISE(ABORT, 'inventory_movements es de solo anexar');
END;

CREATE TRIGGER inventory_movements_no_delete
BEFORE DELETE ON inventory_movements
BEGIN
  SELECT RAISE(ABORT, 'inventory_movements es de solo anexar');
END;

CREATE INDEX products_active_category ON products (active, category_id);
CREATE INDEX products_part_key ON products (part_key);
CREATE INDEX products_name_key ON products (name_key);
CREATE INDEX product_compat_model_years ON product_compat (model_id, year_from, year_to);
CREATE INDEX inventory_movements_product ON inventory_movements (product_id);
