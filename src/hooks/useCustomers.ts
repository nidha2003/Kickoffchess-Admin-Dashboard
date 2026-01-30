'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { CustomersAPI } from '@/services/api';
import { Customer } from '@/types';
import { CustomerFilters, PaginatedResponse } from '@/types/api';

// Query keys factory
export const customersKeys = {
  all: ['customers'] as const,
  lists: () => [...customersKeys.all, 'list'] as const,
  list: (filters: CustomerFilters) => [...customersKeys.lists(), filters] as const,
  details: () => [...customersKeys.all, 'detail'] as const,
  detail: (id: string) => [...customersKeys.details(), id] as const,
};

// List customers with pagination
export function useCustomers(filters: CustomerFilters = {}) {
  return useQuery({
    queryKey: customersKeys.list(filters),
    queryFn: () => CustomersAPI.list(filters),
  });
}

// Get single customer
export function useCustomer(id: string) {
  return useQuery({
    queryKey: customersKeys.detail(id),
    queryFn: () => CustomersAPI.get(id),
    enabled: !!id,
  });
}

// Create customer mutation
export function useCreateCustomer() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (data: Omit<Customer, 'id'>) => CustomersAPI.create(data),
    onSuccess: () => {
      // Invalidate all customer list queries
      queryClient.invalidateQueries({ queryKey: customersKeys.lists() });
    },
  });
}

// Update customer mutation
export function useUpdateCustomer() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Customer> }) => 
      CustomersAPI.update(id, data),
    onSuccess: (_, variables) => {
      // Invalidate the specific customer and all lists
      queryClient.invalidateQueries({ queryKey: customersKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: customersKeys.lists() });
    },
  });
}

// Delete customer mutation
export function useDeleteCustomer() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => CustomersAPI.delete(id),
    onSuccess: () => {
      // Invalidate all customer queries
      queryClient.invalidateQueries({ queryKey: customersKeys.all });
    },
  });
}
