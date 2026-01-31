import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { InvoicesAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { Invoice } from '@/types';
import { InvoiceFilters, PaginatedResponse } from '@/types/api';

export function useInvoices(params?: InvoiceFilters) {
  return useQuery<PaginatedResponse<Invoice>>({
    queryKey: queryKeys.invoices.list(params),
    queryFn: () => InvoicesAPI.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useInvoice(id: string) {
  return useQuery<Invoice>({
    queryKey: queryKeys.invoices.detail(id),
    queryFn: () => InvoicesAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Invoice, 'id'>) => InvoicesAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats }); // Invoices affect dashboard stats
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Invoice> }) => 
      InvoicesAPI.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => InvoicesAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}
