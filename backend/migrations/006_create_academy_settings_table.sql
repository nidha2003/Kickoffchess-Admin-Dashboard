-- Create academy_settings table
CREATE TABLE IF NOT EXISTS academy_settings (
    academy_id UUID PRIMARY KEY REFERENCES academies(id) ON DELETE CASCADE,
    company_name VARCHAR(255) NOT NULL DEFAULT 'My Academy',
    company_email VARCHAR(255),
    company_phone VARCHAR(50),
    company_address TEXT,
    company_logo TEXT,
    tax_rate NUMERIC(5, 2) DEFAULT 0.00,
    currency VARCHAR(3) DEFAULT 'USD',
    invoice_prefix VARCHAR(10) DEFAULT 'INV',
    payment_terms VARCHAR(100) DEFAULT 'Net 30',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

COMMENT ON TABLE academy_settings IS 'Academy-specific configuration and branding';
COMMENT ON COLUMN academy_settings.tax_rate IS 'Default tax rate as percentage (e.g., 18.00 for 18%)';
COMMENT ON COLUMN academy_settings.invoice_prefix IS 'Prefix for invoice numbers';
