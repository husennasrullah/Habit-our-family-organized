-- Migration 019: Tugas berulang + persetujuan orang tua.
-- Dijalankan lewat GORM AutoMigrate; file ini mendokumentasikan skemanya.

ALTER TABLE tasks ADD COLUMN IF NOT EXISTS needs_approval BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS next_task_id UUID;
ALTER TABLE families ADD COLUMN IF NOT EXISTS task_approval BOOLEAN NOT NULL DEFAULT TRUE;
