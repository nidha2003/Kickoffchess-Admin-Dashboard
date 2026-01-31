import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { CustomersAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { Customer, CustomerFilters, PaginatedResponse } from '@/types/api';

export function useCustomers(params?: CustomerFilters) {
  return useQuery<PaginatedResponse<Customer>>({
    queryKey: queryKeys.customers.list(params),
    queryFn: () => CustomersAPI.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useCustomer(id: string) {
  return useQuery<Customer>({
    queryKey: queryKeys.customers.detail(id),
    queryFn: () => CustomersAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Customer, 'id' | 'academy_id' | 'created_at' | 'updated_at'>) => CustomersAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.customers.all });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Customer> }) => 
      CustomersAPI.update(id, data),
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.customers.detail(variables.id) });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => CustomersAPI.delete(id),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: queryKeys.customers.all, type: 'active' });
    },
  });
}
