import { Customer, Invoice } from '@/types';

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

    return res.json();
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

// --- Customers API ---
export const CustomersAPI = {
    list: () => fetchAPI<Customer[]>('/customers'),
    create: (data: Omit<Customer, 'id'>) => fetchAPI<Customer>('/customers', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<Customer>(`/customers/${id}`),
};

// --- Invoices API ---
export const InvoicesAPI = {
    list: () => fetchAPI<Invoice[]>('/invoices'), // Note: Backend implementation pending usually
    create: (data: Omit<Invoice, 'id'>) => fetchAPI<Invoice>('/invoices', {
        method: 'POST',
        body: JSON.stringify(data),
    }),
    get: (id: string) => fetchAPI<Invoice>(`/invoices/${id}`),
};
