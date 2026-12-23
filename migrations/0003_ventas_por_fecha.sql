-- Spec 002: índice para "Lo que más se pide" (ventas netas de los últimos 30 días). Solo añade (P8).
CREATE INDEX inventory_movements_kind_date ON inventory_movements (kind, created_at);
