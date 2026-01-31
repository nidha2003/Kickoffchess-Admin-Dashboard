import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { PayslipsAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { Payslip, PayslipFilters, PaginatedResponse } from '@/types/api';

export function usePayslips(params?: PayslipFilters) {
  return useQuery<PaginatedResponse<Payslip>>({
    queryKey: queryKeys.payslips.list(params),
    queryFn: () => PayslipsAPI.list(params),
    placeholderData: keepPreviousData,
  });
}

export function usePayslip(id: string) {
  return useQuery<Payslip>({
    queryKey: queryKeys.payslips.detail(id),
    queryFn: () => PayslipsAPI.get(id),
    enabled: !!id,
  });
}

export function useCreatePayslip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => PayslipsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payslips.all });
    },
  });
}

export function useUpdatePayslip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) => PayslipsAPI.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payslips.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.payslips.detail(variables.id) });
    },
  });
}

export function useDeletePayslip() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => PayslipsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.payslips.all });
    },
  });
}
