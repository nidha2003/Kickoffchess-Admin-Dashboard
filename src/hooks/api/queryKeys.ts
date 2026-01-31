export const queryKeys = {
  auth: {
    user: ['auth', 'user'] as const,
  },
  dashboard: {
    stats: ['dashboard', 'stats'] as const,
  },
  customers: {
    all: ['customers'] as const,
    list: (params?: object) => ['customers', 'list', params] as const,
    detail: (id: string) => ['customers', 'detail', id] as const,
  },
  invoices: {
    all: ['invoices'] as const,
    list: (params?: object) => ['invoices', 'list', params] as const,
    detail: (id: string) => ['invoices', 'detail', id] as const,
  },
  services: {
    all: ['services'] as const,
    list: (params?: object) => ['services', 'list', params] as const,
    detail: (id: string) => ['services', 'detail', id] as const,
  },
  employees: {
    all: ['employees'] as const,
    list: (params?: object) => ['employees', 'list', params] as const,
    detail: (id: string) => ['employees', 'detail', id] as const,
  },
  payslips: {
    all: ['payslips'] as const,
    list: (params?: object) => ['payslips', 'list', params] as const,
    detail: (id: string) => ['payslips', 'detail', id] as const,
  },
  reports: {
    all: ['reports'] as const,
    list: (params?: object) => ['reports', 'list', params] as const,
    detail: (id: string) => ['reports', 'detail', id] as const,
  },
  settings: {
    all: ['settings'] as const,
  },
};
