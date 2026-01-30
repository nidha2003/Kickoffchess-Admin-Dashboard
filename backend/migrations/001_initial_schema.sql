-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Academies (Tenants)
CREATE TABLE academies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Academy Members (Auth Link)
-- Links Supabase Auth Users to Academies with roles
CREATE TYPE user_role AS ENUM ('admin', 'coach', 'staff');

CREATE TABLE academy_members (
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL, -- References auth.users provided by Supabase
    role user_role NOT NULL DEFAULT 'staff',
    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (academy_id, user_id)
);
CREATE INDEX idx_academy_members_user ON academy_members(user_id);


-- 3. Customers (Students)
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    email TEXT,
    lichess_username TEXT,
    phone TEXT,
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
-- Composite index for RLS performance
CREATE INDEX idx_customers_academy ON customers(academy_id, id);


-- 4. Invoices
CREATE TYPE invoice_status AS ENUM ('draft', 'paid', 'unpaid', 'overdue');

CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    
    number TEXT NOT NULL, -- e.g. "INV-001"
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE,
    status invoice_status NOT NULL DEFAULT 'draft',
    
    -- Monetary values as NUMERIC for precision
    subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    tax_rate NUMERIC(5, 2) NOT NULL DEFAULT 0 CHECK (tax_rate >= 0),
    tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    discount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
    total NUMERIC(12, 2) NOT NULL DEFAULT 0,
    
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Enforce unique invoice number per academy
    UNIQUE(academy_id, number)
);
CREATE INDEX idx_invoices_academy_status ON invoices(academy_id, status);
CREATE INDEX idx_invoices_academy_date ON invoices(academy_id, date);


-- 5. Invoice Items
CREATE TABLE invoice_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE, -- Denormalized for RLS
    
    description TEXT NOT NULL,
    quantity NUMERIC(10, 2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
    amount NUMERIC(12, 2) NOT NULL DEFAULT 0
);
CREATE INDEX idx_invoice_items_invoice ON invoice_items(invoice_id);


-- 6. Invoice Counters (For transactional numbering)
CREATE TABLE invoice_counters (
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    last_number INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (academy_id)
);

-- 7. Background Jobs (For async scaling)
CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type TEXT NOT NULL, -- e.g., 'report_generation', 'email_invoice'
    payload JSONB NOT NULL DEFAULT '{}',
    status TEXT NOT NULL DEFAULT 'pending', -- pending, processing, completed, failed
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    processed_at TIMESTAMPTZ,
    error TEXT
);
CREATE INDEX idx_jobs_status ON jobs(status);


-- ROW LEVEL SECURITY (RLS) policies
-- Note: We assume the application sets the current role/claims in the session
-- via `set_config('request.jwt.claims', ..., true)` or similar.
-- Or more standardly in Supabase: `auth.jwt() ->> 'academy_id'`.

ALTER TABLE academies ENABLE ROW LEVEL SECURITY;
ALTER TABLE academy_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_counters ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

-- Policy Helper Function
-- Extracts academy_id from the current JWT session
CREATE OR REPLACE FUNCTION current_academy_id() RETURNS UUID AS $$
BEGIN
    RETURN (auth.jwt() ->> 'academy_id')::UUID;
END;
$$ LANGUAGE plpgsql STABLE SECURITY DEFINER;


-- Policies
-- 1. Academies: Users can view their own academy
CREATE POLICY "Users can view own academy" ON academies
    FOR SELECT USING (id = current_academy_id());

-- 2. Customers: View/Edit for same academy
CREATE POLICY "Academy Isolation: Customers" ON customers
    USING (academy_id = current_academy_id());

-- 3. Invoices: View/Edit for same academy
CREATE POLICY "Academy Isolation: Invoices" ON invoices
    USING (academy_id = current_academy_id());

-- 4. Invoice Items
CREATE POLICY "Academy Isolation: Invoice Items" ON invoice_items
    USING (academy_id = current_academy_id());

-- 5. Jobs: Only Admin can see/manage specific jobs (Placeholder logic)
-- Real logic might involve queuing system accessing this table as service role.
-- But for dashboard visibility:
-- CREATE POLICY "Admins view jobs" ON jobs USING ( ... );


-- Trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_customers_modtime BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_modtime BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
