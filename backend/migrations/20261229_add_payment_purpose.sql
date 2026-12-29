-- Apply once to an existing MOAMELE database before running the updated backend.
-- SQLite and PostgreSQL both support this ADD COLUMN form.
ALTER TABLE payment_orders
ADD COLUMN purpose VARCHAR(32) NOT NULL DEFAULT 'initial_plan';
