-- Migration 018: Pemasukan keluarga.
-- Dijalankan lewat GORM AutoMigrate; file ini mendokumentasikan skemanya.

CREATE TABLE IF NOT EXISTS incomes (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id    UUID NOT NULL,
    created_by   UUID NOT NULL,
    amount       NUMERIC(15,2) NOT NULL,
    category     TEXT NOT NULL,
    description  TEXT NOT NULL DEFAULT '',
    date         DATE NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at   TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_income_family_date ON incomes (family_id, date);
