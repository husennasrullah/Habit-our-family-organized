-- Migration 017: Menu Ibadah — lokasi/pengingat keluarga dan catatan ibadah harian anggota.
-- Dijalankan lewat GORM AutoMigrate; file ini mendokumentasikan skemanya.
-- Jadwal sholat tidak disimpan: dihitung dari koordinat (metode Kemenag) setiap permintaan.

CREATE TABLE IF NOT EXISTS ibadah_settings (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id           UUID NOT NULL UNIQUE REFERENCES families(id) ON DELETE CASCADE,
    city                TEXT NOT NULL,
    latitude            DOUBLE PRECISION NOT NULL,
    longitude           DOUBLE PRECISION NOT NULL,
    timezone            TEXT NOT NULL DEFAULT 'Asia/Jakarta', -- Asia/Jakarta | Asia/Makassar | Asia/Jayapura
    hijri_offset        INTEGER NOT NULL DEFAULT 0,           -- koreksi tanggal Hijriah -2..2
    adj_subuh           INTEGER NOT NULL DEFAULT 0,           -- koreksi menit per waktu -10..10
    adj_dzuhur          INTEGER NOT NULL DEFAULT 0,
    adj_ashar           INTEGER NOT NULL DEFAULT 0,
    adj_maghrib         INTEGER NOT NULL DEFAULT 0,
    adj_isya            INTEGER NOT NULL DEFAULT 0,
    prayer_reminder     BOOLEAN NOT NULL DEFAULT FALSE,
    prayer_lead_minutes INTEGER NOT NULL DEFAULT 0,
    dzikir_reminder     BOOLEAN NOT NULL DEFAULT FALSE,
    fasting_reminder    BOOLEAN NOT NULL DEFAULT FALSE,
    friday_reminder     BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by          UUID,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at          TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS ibadah_logs (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id      UUID NOT NULL REFERENCES families(id) ON DELETE CASCADE,
    member_id      UUID NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
    date           DATE NOT NULL,
    subuh          BOOLEAN NOT NULL DEFAULT FALSE,
    dzuhur         BOOLEAN NOT NULL DEFAULT FALSE,
    ashar          BOOLEAN NOT NULL DEFAULT FALSE,
    maghrib        BOOLEAN NOT NULL DEFAULT FALSE,
    isya           BOOLEAN NOT NULL DEFAULT FALSE,
    tahajud        BOOLEAN NOT NULL DEFAULT FALSE,
    dhuha          BOOLEAN NOT NULL DEFAULT FALSE,
    dzikir_pagi    BOOLEAN NOT NULL DEFAULT FALSE,
    dzikir_petang  BOOLEAN NOT NULL DEFAULT FALSE,
    puasa          BOOLEAN NOT NULL DEFAULT FALSE,
    sedekah        BOOLEAN NOT NULL DEFAULT FALSE,
    tilawah_pages  INTEGER NOT NULL DEFAULT 0,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at     TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_ibadah_log_member_date ON ibadah_logs (family_id, member_id, date);
CREATE INDEX IF NOT EXISTS idx_ibadah_logs_date ON ibadah_logs (date);
