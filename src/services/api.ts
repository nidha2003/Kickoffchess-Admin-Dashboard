import { Invoice } from '@/types';
import { Customer } from '@/types/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

const TOKEN_KEY = 'auth_token';

// Get JWT token from localStorage
const getAuthToken = () => {
    return localStorage.getItem(TOKEN_KEY);
};

// Store JWT token
const setAuthToken = (token: string) => {
    localStorage.setItem(TOKEN_KEY, token);
};

// Clear JWT token
const clearAuthToken = () => {
    localStorage.removeItem(TOKEN_KEY);
};

const headers = () => {
    const token = getAuthToken();
    return {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    };
};

// Generic Fetch Wrapper
async function fetchAPI<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers: {
            ...headers(),
            ...options.headers,
        },
    });

    if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        throw new Error(errorBody.error || `API Error: ${res.statusText}`);
    }

    // Handle empty responses (e.g., 204 No Content for DELETE)
    const contentLength = res.headers.get('content-length');
    if (res.status === 204 || contentLength === '0') {
        return undefined as T;
    }

    // Try to parse JSON, return undefined if empty
    const text = await res.text();
    if (!text) {
        return undefined as T;
    }
    
    return JSON.parse(text) as T;
}

// --- Auth API ---
export const AuthAPI = {
    login: async (passcode: string) => {
        const response = await fetchAPI<{ token: string; academy_id: string; name: string }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ passcode }),
        });
        setAuthToken(response.token);
        return response;
    },
    logout: () => {
        clearAuthToken();
    },
    isAuthenticated: () => {
        return !!getAuthToken();
    },
};

// Helper to build query string
function buildQueryString(params: Record<string, string | number | boolean | null | undefined>): string {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            searchParams.append(key, String(value));
        }
    });
    const query = searchParams.toString();
    return query ? `?${query}` : '';
}

// --- Customers API ---
export const CustomersAPI = {
    list: (params?: import('@/types/api').CustomerFilters) => 
        fetchAPI<import('@/types/api').PaginatedResponse<Customer>>(`/customers${buildQueryString(params as any || {})}`),
    create: (data: Omit<Customer, 'id' | 'academy_id' | 'created_at' | 'updated_at'>) => fetchAPI<Customer>('/customers', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<Customer>(`/customers/${id}`),
    update: (id: string, data: Partial<Customer>) => fetchAPI<Customer>(`/customers/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
    delete: (id: string) => fetchAPI<void>(`/customers/${id}`, {
        method: 'DELETE',
    }),
};

// --- Invoices API ---
export const InvoicesAPI = {
    list: (params?: import('@/types/api').InvoiceFilters) => 
        fetchAPI<import('@/types/api').PaginatedResponse<Invoice>>(`/invoices${buildQueryString(params || {})}`),
    create: (data: Record<string, unknown>) => fetchAPI<Invoice>('/invoices', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<Invoice>(`/invoices/${id}`),
    update: (id: string, data: Partial<Invoice>) => fetchAPI<Invoice>(`/invoices/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
    delete: (id: string) => fetchAPI<void>(`/invoices/${id}`, {
        method: 'DELETE',
    }),
};

// --- Services API ---
export const ServicesAPI = {
    list: (params?: import('@/types/api').QueryParams) => 
        fetchAPI<import('@/types/api').PaginatedResponse<import('@/types/api').Service>>(`/services${buildQueryString(params || {})}`),
    create: (data: unknown) => fetchAPI<import('@/types/api').Service>('/services', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<import('@/types/api').Service>(`/services/${id}`),
    update: (id: string, data: unknown) => fetchAPI<import('@/types/api').Service>(`/services/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
    delete: (id: string) => fetchAPI<void>(`/services/${id}`, {
        method: 'DELETE',
    }),
};

// --- Employees API ---
export const EmployeesAPI = {
    list: (params?: import('@/types/api').EmployeeFilters) => 
        fetchAPI<import('@/types/api').PaginatedResponse<import('@/types/api').Employee>>(`/employees${buildQueryString(params || {})}`),
    create: (data: unknown) => fetchAPI<import('@/types/api').Employee>('/employees', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<import('@/types/api').Employee>(`/employees/${id}`),
    update: (id: string, data: unknown) => fetchAPI<import('@/types/api').Employee>(`/employees/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
    delete: (id: string) => fetchAPI<void>(`/employees/${id}`, {
        method: 'DELETE',
    }),
};

// --- Payslips API ---
export const PayslipsAPI = {
    list: (params?: import('@/types/api').PayslipFilters) => 
        fetchAPI<import('@/types/api').PaginatedResponse<import('@/types/api').Payslip>>(`/payslips${buildQueryString(params || {})}`),
    create: (data: unknown) => fetchAPI<import('@/types/api').Payslip>('/payslips', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<import('@/types/api').Payslip>(`/payslips/${id}`),
    update: (id: string, data: unknown) => fetchAPI<import('@/types/api').Payslip>(`/payslips/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
    delete: (id: string) => fetchAPI<void>(`/payslips/${id}`, {
        method: 'DELETE',
    }),
};

// --- Reports API ---
export const ReportsAPI = {
    list: (params?: import('@/types/api').ReportFilters) => 
        fetchAPI<import('@/types/api').PaginatedResponse<import('@/types/api').ProgressReport>>(`/reports${buildQueryString(params || {})}`),
    create: (data: unknown) => fetchAPI<import('@/types/api').ProgressReport>('/reports', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<import('@/types/api').ProgressReport>(`/reports/${id}`),
    update: (id: string, data: unknown) => fetchAPI<import('@/types/api').ProgressReport>(`/reports/${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
    delete: (id: string) => fetchAPI<void>(`/reports/${id}`, {
        method: 'DELETE',
    }),
};

// --- Settings API ---
export const SettingsAPI = {
    get: () => fetchAPI<import('@/types/api').Settings>('/settings'),
    update: (data: unknown) => fetchAPI<import('@/types/api').Settings>('/settings', {
        method: 'PUT',
        body: JSON.stringify(data),
    }),
};

// --- Dashboard API ---
export const DashboardAPI = {
    getStats: () => fetchAPI<import('@/types/api').DashboardStats>('/dashboard'),
};
