ALTER TABLE invoices 
ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR';

-- Index for analytics if needed
CREATE INDEX idx_invoices_currency ON invoices(currency);
