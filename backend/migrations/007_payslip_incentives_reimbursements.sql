-- Migration: Replace hours_worked with incentives and reimbursements
-- This migration removes the hours_worked column and adds incentives and reimbursements columns

-- Drop hours_worked column
ALTER TABLE payslips DROP COLUMN IF EXISTS hours_worked;

-- Add incentives column
ALTER TABLE payslips ADD COLUMN IF NOT EXISTS incentives NUMERIC(10, 2) NOT NULL DEFAULT 0;

-- Add reimbursements column
ALTER TABLE payslips ADD COLUMN IF NOT EXISTS reimbursements NUMERIC(10, 2) NOT NULL DEFAULT 0;

-- Add comments
COMMENT ON COLUMN payslips.incentives IS 'Additional incentives or bonuses paid to employee';
COMMENT ON COLUMN payslips.reimbursements IS 'Expense reimbursements paid to employee';
