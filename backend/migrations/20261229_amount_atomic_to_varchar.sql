-- PostgreSQL migration for payment_orders.amount_atomic.
-- The column stores USDT base units (up to 78 decimal digits); BIGINT is too small.
-- SQLite databases created from the current SQLAlchemy model already use TEXT affinity.
-- For an existing SQLite database, back it up and rebuild payment_orders with
-- amount_atomic TEXT NOT NULL, copying all columns and indexes before deploying.

ALTER TABLE payment_orders
ALTER COLUMN amount_atomic TYPE VARCHAR(78)
USING amount_atomic::text;
