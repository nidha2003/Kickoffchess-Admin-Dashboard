-- Add metrics column to progress_reports table to store rich data (JSON)
ALTER TABLE progress_reports ADD COLUMN metrics JSONB DEFAULT '{}'::jsonb;
