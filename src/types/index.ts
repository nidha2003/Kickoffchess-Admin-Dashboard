export interface CompanySettings {
  name: string;
  address: string;
  logoUrl?: string; // Data URL or placeholder path
  signatureUrl?: string; // Data URL or placeholder path
  email?: string;
  phone?: string;
  website?: string;
}

export interface Service {
  id: string;
  name: string;
  description?: string;
  currency: string;
  basePrice: number;
}

export interface Customer {
  id: string;
  academy_id: string;
  name: string;
  address?: string | null;
  email?: string | null;
  phone?: string | null;
  lichess_username?: string | null;
  parent_name?: string;
  age?: number;
  country?: string;
  timezone?: string;
  whatsapp_number?: string;
  service_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  name: string;
  designation: string;
  joiningDate: string; // ISO Date
  pan?: string; // Optional
  bankAccount?: string;
  ifsc?: string;
  establishment?: string; // For Form XI
}

export interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  date: string; // ISO Date
  customer_id: string;
  customer_name?: string; // From JOIN
  customer_address?: string; // From JOIN
  items?: InvoiceItem[];
  sub_total: number;
  tax_rate: number;
  tax_amount: number;
  discount: number;
  total: number;
  currency: string;
  notes?: string;
  status: 'draft' | 'paid' | 'unpaid';
}

export interface EarningsItem {
  id: string;
  name: string; // Basic, HRA, etc.
  amount: number;
}

export interface DeductionItem {
  id: string;
  name: string; // PF, Tax, etc.
  amount: number;
}

export interface Payslip {
  id: string;
  employeeId: string;
  employeeName: string; // Snapshot
  designation: string; // Snapshot
  wagePeriod: string; // e.g., "January 2026"
  dateOfIssue: string; // ISO Date
  workedDays: number;
  earnings: EarningsItem[];
  deductions: DeductionItem[];
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
}

export interface ProgressReport {
  id: string;
  customer_id: string; // Changed from customerId to match API response
  academy_id: string;
  report_date: string; // ISO Date
  progress_notes: string;
  lichess_rating: number;
  games_played: number;
  improvements: string;
  recommendations: string;
  metrics?: any; // Rich Lichess Data (JSON)
  created_at: string;
  updated_at: string;
}
