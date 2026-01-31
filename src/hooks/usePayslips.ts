'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PayslipsAPI } from '@/services/api';
import type { PayslipFilters } from '@/types/api';

export const payslipsKeys = {
  all: ['payslips'] as const,
  lists: () => [...payslipsKeys.all, 'list'] as const,
  list: (filters: PayslipFilters) => [...payslipsKeys.lists(), filters] as const,
  details: () => [...payslipsKeys.all, 'detail'] as const,
  detail: (id: string) => [...payslipsKeys.details(), id] as const,
};

export function usePayslips(filters: PayslipFilters = {}) {
  return useQuery({
    queryKey: payslipsKeys.list(filters),
    queryFn: () => PayslipsAPI.list(filters),
  });
}

export function usePayslip(id: string) {
  return useQuery({
    queryKey: payslipsKeys.detail(id),
    queryFn: () => PayslipsAPI.get(id),
    enabled: !!id,
  });
}

export function useCreatePayslip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => PayslipsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: payslipsKeys.lists() });
    },
  });
}

export function useDeletePayslip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => PayslipsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: payslipsKeys.all });
    },
  });
}
