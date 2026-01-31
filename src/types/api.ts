export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
  [key: string]: any;
}

export interface CustomerFilters extends QueryParams {
  country?: string;
  timezone?: string;
  service_id?: string;
}

export interface InvoiceFilters extends QueryParams {
  status?: 'Draft' | 'Paid' | 'Unpaid';
  customer_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface EmployeeFilters extends QueryParams {
  designation?: string;
}

export interface PayslipFilters extends QueryParams {
  employee_id?: string;
  wage_period?: string;
}

export interface ReportFilters extends QueryParams {
  customer_id?: string;
  date_from?: string;
  date_to?: string;
}

// Entity Types
export interface Customer {
  id: string;
  academy_id: string;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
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

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit_price: number;
  amount: number;
}

export interface Invoice {
  id: string;
  academy_id: string;
  customer_id: string;
  customer_name?: string; // Optional as it might be joined
  invoice_number: string;
  date: string;
  due_date: string;
  status: 'Draft' | 'Paid' | 'Unpaid';
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total: number;
  currency: string;
  notes: string;
  items?: InvoiceItem[];
  created_at: string;
  updated_at: string;
}
export interface Service {
  id: string;
  academy_id: string;
  name: string;
  description: string;
  currency: string;
  base_price: number;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  academy_id: string;
  name: string;
  email?: string;
  phone?: string;
  designation?: string;
  hourly_rate: number;
  pan?: string;
  bank_account?: string;
  ifsc?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Payslip {
  id: string;
  academy_id: string;
  employee_id: string;
  wage_period: string;
  incentives: number;
  reimbursements: number;
  total_wage: number;
  payment_date: string;
  payment_method: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface ProgressReport {
  id: string;
  academy_id: string;
  customer_id: string;
  report_date: string;
  progress_notes: string;
  lichess_rating: number;
  games_played: number;
  improvements: string;
  recommendations: string;
  metrics?: any;
  created_at: string;
  updated_at: string;
}

export interface Settings {
  academy_id: string;
  company_name: string;
  company_email: string;
  company_phone: string;
  company_address: string;
  company_logo: string;
  tax_rate: number;
  currency: string;
  invoice_prefix: string;
  payment_terms: string;
}

export interface DashboardStats {
  total_customers: number;
  total_invoices: number;
  total_employees: number;
  total_revenue: number;
  pending_amount: number;
  pending_invoices: number;
  paid_invoices: number;
  overdue_invoices: number;
  recent_customers: number;
  monthly_revenue: number;
}
