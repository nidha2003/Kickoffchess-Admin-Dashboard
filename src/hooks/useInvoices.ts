'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { InvoicesAPI } from '@/services/api';
import { Invoice } from '@/types';
import { InvoiceFilters } from '@/types/api';

// Query keys factory
export const invoicesKeys = {
  all: ['invoices'] as const,
  lists: () => [...invoicesKeys.all, 'list'] as const,
  list: (filters: InvoiceFilters) => [...invoicesKeys.lists(), filters] as const,
  details: () => [...invoicesKeys.all, 'detail'] as const,
  detail: (id: string) => [...invoicesKeys.details(), id] as const,
};

// List invoices with pagination
export function useInvoices(filters: InvoiceFilters = {}) {
  return useQuery({
    queryKey: invoicesKeys.list(filters),
    queryFn: () => InvoicesAPI.list(filters),
  });
}

// Get single invoice
export function useInvoice(id: string) {
  return useQuery({
    queryKey: invoicesKeys.detail(id),
    queryFn: () => InvoicesAPI.get(id),
    enabled: !!id,
  });
}

// Create invoice mutation
export function useCreateInvoice() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: Omit<Invoice, 'id'>) => InvoicesAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
    },
  });
}

// Update invoice mutation
export function useUpdateInvoice() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Invoice> }) => 
      InvoicesAPI.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: invoicesKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: invoicesKeys.lists() });
    },
  });
}

// Delete invoice mutation
export function useDeleteInvoice() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => InvoicesAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
    },
  });
}
