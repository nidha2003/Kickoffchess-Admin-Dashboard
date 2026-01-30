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
  name: string;
  address: string;
  email?: string;
  phone?: string;
  country?: string;
  timezone?: string;
  currency?: string;
  serviceId?: string;
  lichessUsername?: string;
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
  invoiceNumber: string;
  date: string; // ISO Date
  customerId: string;
  customerName: string; // Snapshot
  customerAddress: string; // Snapshot
  items: InvoiceItem[];
  subTotal: number;
  discount: number; // New field
  total: number;
  notes?: string;
  status: 'Draft' | 'Paid' | 'Unpaid';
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
  customerId: string;
  customerName: string;
  reportDate: string; // ISO Date
  title: string;
  strengths: string[];
  weaknesses: string[];
  tacticsScore: number; // 0-10 or percentage
  strategyScore: number;
  endgameScore: number;
  openingRepertoire: string; // Text description
  instructorComments: string;
  ratingHistory?: { date: string; rating: number }[];
  gameStats?: { total: number; wins: number; losses: number; draws: number };
}
