-- Create progress_reports table  
CREATE TABLE IF NOT EXISTS progress_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    academy_id UUID NOT NULL REFERENCES academies(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    report_date DATE NOT NULL,
    progress_notes TEXT,
    lichess_rating INTEGER,
    games_played INTEGER DEFAULT 0,
    improvements TEXT,
    recommendations TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_progress_reports_academy_id ON progress_reports(academy_id);
CREATE INDEX idx_progress_reports_customer_id ON progress_reports(customer_id);
CREATE INDEX idx_progress_reports_report_date ON progress_reports(report_date);

COMMENT ON TABLE progress_reports IS 'Student progress reports and assessments';
COMMENT ON COLUMN progress_reports.lichess_rating IS 'Current Lichess rating';
