-- Create payslips table
CREATE TABLE IF NOT EXISTS payslips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    employee_id UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    wage_period VARCHAR(50) NOT NULL,
    hours_worked NUMERIC(8, 2) NOT NULL,
    total_wage NUMERIC(10, 2) NOT NULL,
    payment_date DATE NOT NULL,
    payment_method VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_payslips_academy_id ON payslips(academy_id);
CREATE INDEX idx_payslips_employee_id ON payslips(employee_id);
CREATE INDEX idx_payslips_wage_period ON payslips(wage_period);
CREATE INDEX idx_payslips_payment_date ON payslips(payment_date);

COMMENT ON TABLE payslips IS 'Employee payslips and wage information';
COMMENT ON COLUMN payslips.wage_period IS 'e.g., "January 2026" or "2026-01"';
