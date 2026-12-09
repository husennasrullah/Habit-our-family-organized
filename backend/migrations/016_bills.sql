-- Migration 016: Tagihan Rutin keluarga dan riwayat pembayarannya.
-- Dijalankan lewat GORM AutoMigrate; file ini mendokumentasikan skemanya.

CREATE TABLE IF NOT EXISTS bills (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id      UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    created_by     UUID NOT NULL REFERENCES family_members(id),
    name           TEXT NOT NULL,
    category       TEXT NOT NULL DEFAULT 'Tagihan & Utilitas',
    amount         NUMERIC(15,2) NOT NULL,
    cycle          TEXT NOT NULL DEFAULT 'monthly',
    due_day        INTEGER NOT NULL,
    next_due_date  DATE NOT NULL,
    reminder_days  INTEGER NOT NULL DEFAULT 3,
    payer_id       UUID REFERENCES family_members(id),
    notes          TEXT NOT NULL DEFAULT '',
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_bills_family_id ON bills(family_id);
CREATE INDEX IF NOT EXISTS idx_bills_next_due_date ON bills(next_due_date);

CREATE TABLE IF NOT EXISTS bill_payments (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id   UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    bill_id     UUID NOT NULL REFERENCES bills(id),
    due_date    DATE NOT NULL,
    paid_date   DATE NOT NULL,
    amount      NUMERIC(15,2) NOT NULL,
    expense_id  UUID REFERENCES expenses(id),
    paid_by     UUID NOT NULL REFERENCES family_members(id),
    note        TEXT NOT NULL DEFAULT '',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at  TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_bill_payments_family_id ON bill_payments(family_id);
-- Satu periode hanya bisa dibayar sekali, sehingga klik ganda tidak mencatat dua pengeluaran.
CREATE UNIQUE INDEX IF NOT EXISTS idx_bill_payment_period ON bill_payments(bill_id, due_date) WHERE deleted_at IS NULL;
