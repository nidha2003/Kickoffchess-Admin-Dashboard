import { Customer, Invoice } from '@/types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

// Helper to get token from localStorage (Supabase default key pattern)
const getAuthToken = () => {
    // Basic search for Supabase token in localStorage
    for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('sb-') && key.endsWith('-auth-token')) {
            const item = localStorage.getItem(key);
            if (item) {
                try {
                    const parsed = JSON.parse(item);
                    return parsed.access_token;
                } catch (e) {
                    console.error("Failed to parse auth token", e);
                }
            }
        }
    }
    return null;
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
