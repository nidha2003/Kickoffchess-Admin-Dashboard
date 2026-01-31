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
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats }); // Invoices affect dashboard stats
    },
  });
}

export function useUpdateInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Invoice> }) => 
      InvoicesAPI.update(id, data),
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.invoices.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.invoices.detail(variables.id) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.stats });
    },
  });
}

export function useDeleteInvoice() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => InvoicesAPI.delete(id),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: queryKeys.invoices.all, type: 'active' });
      await queryClient.refetchQueries({ queryKey: queryKeys.dashboard.stats, type: 'active' });
    },
  });
}
