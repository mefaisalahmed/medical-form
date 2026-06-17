-- ============================================================
--  Patient Daily Care Tracker — Supabase Schema
--  Run this in your Supabase SQL Editor (Dashboard → SQL Editor)
-- ============================================================

-- Enable UUID generation (already enabled on Supabase by default)
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Main table ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS care_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Header fields (indexed for fast filtering)
  patient_name    TEXT NOT NULL,
  record_date     DATE NOT NULL,
  day_of_week     TEXT,
  mood            TEXT,
  pain_level      TEXT,
  alertness_level TEXT,

  -- JSONB columns for structured array data
  meals           JSONB NOT NULL DEFAULT '[]',
  toilet          JSONB NOT NULL DEFAULT '[]',
  personal_care   JSONB NOT NULL DEFAULT '[]',
  therapy         JSONB NOT NULL DEFAULT '[]',
  housekeeping    JSONB NOT NULL DEFAULT '[]',
  appointments    JSONB NOT NULL DEFAULT '[]',
  plans_for_tomorrow JSONB NOT NULL DEFAULT '[]',
  medications     JSONB NOT NULL DEFAULT '[]',
  activities      JSONB NOT NULL DEFAULT '[]',
  vitals          JSONB NOT NULL DEFAULT '{}',
  notes           JSONB NOT NULL DEFAULT '[]',
  supplies        JSONB NOT NULL DEFAULT '[]'
);

-- ── Indexes ───────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_care_records_patient_name ON care_records (patient_name);
CREATE INDEX IF NOT EXISTS idx_care_records_record_date  ON care_records (record_date DESC);

-- ── Auto-update updated_at ────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS care_records_updated_at ON care_records;
CREATE TRIGGER care_records_updated_at
  BEFORE UPDATE ON care_records
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── Row Level Security (RLS) ──────────────────────────────────────────────────
-- Option A: Public access (no login required) — good for a private/internal tool
-- Option B: Authenticated only — uncomment the section below to require login

-- Option A: allow all (simplest for internal tools)
ALTER TABLE care_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow full access to all"
  ON care_records
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ── Option B: authenticated users only (uncomment to use instead of Option A)
-- ALTER TABLE care_records ENABLE ROW LEVEL SECURITY;
--
-- CREATE POLICY "Authenticated users can read all records"
--   ON care_records FOR SELECT
--   USING (auth.role() = 'authenticated');
--
-- CREATE POLICY "Authenticated users can insert records"
--   ON care_records FOR INSERT
--   WITH CHECK (auth.role() = 'authenticated');
--
-- CREATE POLICY "Authenticated users can update records"
--   ON care_records FOR UPDATE
--   USING (auth.role() = 'authenticated');
--
-- CREATE POLICY "Authenticated users can delete records"
--   ON care_records FOR DELETE
--   USING (auth.role() = 'authenticated');

-- ── Done ──────────────────────────────────────────────────────────────────────
-- Verify:
-- SELECT * FROM care_records;
