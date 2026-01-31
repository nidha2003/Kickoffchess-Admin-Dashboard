-- Create employees table
CREATE TABLE IF NOT EXISTS employees (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    designation VARCHAR(100),
    hourly_rate NUMERIC(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_employees_academy_id ON employees(academy_id);
CREATE INDEX idx_employees_designation ON employees(designation);
CREATE INDEX idx_employees_email ON employees(email);

COMMENT ON TABLE employees IS 'Chess academy employees and coaches';
COMMENT ON COLUMN employees.hourly_rate IS 'Hourly rate for the employee';
