-- Productos y precios en el panel (spec 007). Compatible con la versión anterior: no lee ninguna de las dos.

-- Sube con cada cambio desde el panel: quien guarda con una versión vieja no pisa el cambio de otra persona (CA11).
ALTER TABLE products ADD COLUMN version INTEGER NOT NULL DEFAULT 1;

-- La lista del panel, ya ordenada por nombre.
CREATE INDEX products_active_name ON products (active, name_key, id);
