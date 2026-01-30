import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { get, set, del } from 'idb-keyval';
import { 
  Invoice, 
  Payslip, 
  CompanySettings, 
  Customer, 
  Employee,
  Service,
  ProgressReport
} from '@/types';

// Custom IDB storage for Zustand
const storage: StateStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return (await get(name)) || null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await set(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await del(name);
  },
};

interface AppState {
  companySettings: CompanySettings | null;
  setCompanySettings: (settings: CompanySettings) => void;

  customers: Customer[];
  addCustomer: (customer: Customer) => void;
  updateCustomer: (customer: Customer) => void;
  deleteCustomer: (id: string) => void;

  employees: Employee[];
  addEmployee: (employee: Employee) => void;
  updateEmployee: (employee: Employee) => void;
  deleteEmployee: (id: string) => void;

  invoices: Invoice[];
  addInvoice: (invoice: Invoice) => void;
  updateInvoice: (invoice: Invoice) => void;
  deleteInvoice: (id: string) => void;

  payslips: Payslip[];
  addPayslip: (payslip: Payslip) => void;
  updatePayslip: (payslip: Payslip) => void;
  deletePayslip: (id: string) => void;

  services: Service[];
  addService: (service: Service) => void;
  updateService: (service: Service) => void;
  deleteService: (id: string) => void;

  // Authentication
  isAuthenticated: boolean;
  login: () => void;
  logout: () => void;

  // Progress Reports
  progressReports: ProgressReport[];
  addProgressReport: (report: ProgressReport) => void;
  updateProgressReport: (report: ProgressReport) => void;
  deleteProgressReport: (id: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      companySettings: null,
      setCompanySettings: (settings) => set({ companySettings: settings }),

      customers: [],
      addCustomer: (customer) => set((state) => ({ customers: [...state.customers, customer] })),
      updateCustomer: (customer) => set((state) => ({
        customers: state.customers.map((c) => (c.id === customer.id ? customer : c)),
      })),
      deleteCustomer: (id) => set((state) => ({
        customers: state.customers.filter((c) => c.id !== id),
      })),

      employees: [],
      addEmployee: (employee) => set((state) => ({ employees: [...state.employees, employee] })),
      updateEmployee: (employee) => set((state) => ({
        employees: state.employees.map((e) => (e.id === employee.id ? employee : e)),
      })),
      deleteEmployee: (id) => set((state) => ({
        employees: state.employees.filter((e) => e.id !== id),
      })),

      invoices: [],
      addInvoice: (invoice) => set((state) => ({ invoices: [...state.invoices, invoice] })),
      updateInvoice: (invoice) => set((state) => ({
        invoices: state.invoices.map((i) => (i.id === invoice.id ? invoice : i)),
      })),
      deleteInvoice: (id) => set((state) => ({
        invoices: state.invoices.filter((i) => i.id !== id),
      })),

      payslips: [],
      addPayslip: (payslip) => set((state) => ({ payslips: [...state.payslips, payslip] })),
      updatePayslip: (payslip) => set((state) => ({
        payslips: state.payslips.map((p) => (p.id === payslip.id ? payslip : p)),
      })),
      deletePayslip: (id) => set((state) => ({
        payslips: state.payslips.filter((p) => p.id !== id),
      })),

      services: [],
      addService: (service) => set((state) => ({ services: [...state.services, service] })),
      updateService: (service) => set((state) => ({
        services: state.services.map((s) => (s.id === service.id ? service : s)),
      })),
      deleteService: (id) => set((state) => ({
        services: state.services.filter((s) => s.id !== id),
      })),

      isAuthenticated: false,
      login: () => set({ isAuthenticated: true }),
      logout: () => set({ isAuthenticated: false }),

      progressReports: [],
      addProgressReport: (report) => set((state) => ({ progressReports: [...state.progressReports, report] })),
      updateProgressReport: (report) => set((state) => ({
        progressReports: state.progressReports.map((r) => (r.id === report.id ? report : r)),
      })),
      deleteProgressReport: (id) => set((state) => ({
        progressReports: state.progressReports.filter((r) => r.id !== id),
      })),
    }),
    {
      name: 'invoice-generator-storage',
      storage: createJSONStorage(() => storage),
    }
  )
);
