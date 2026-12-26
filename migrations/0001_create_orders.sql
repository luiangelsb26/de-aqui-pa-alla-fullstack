CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL CHECK(length(phone) = 9),
  service TEXT NOT NULL,
  pickup TEXT NOT NULL,
  destination TEXT NOT NULL,
  pickup_map TEXT NOT NULL,
  delivery_map TEXT NOT NULL,
  requested_when TEXT NOT NULL DEFAULT 'Lo antes posible',
  size TEXT NOT NULL,
  weight TEXT NOT NULL DEFAULT 'No estoy seguro',
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received' CHECK(status IN ('received', 'quoted', 'approved', 'in_transit', 'delivered', 'cancelled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_status_created_at ON orders(status, created_at DESC);