import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { ReportsAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { ProgressReport, ReportFilters, PaginatedResponse } from '@/types/api';

export function useReports(params?: ReportFilters) {
  return useQuery<PaginatedResponse<ProgressReport>>({
    queryKey: queryKeys.reports.list(params),
    queryFn: () => ReportsAPI.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useReport(id: string) {
  return useQuery<ProgressReport>({
    queryKey: queryKeys.reports.detail(id),
    queryFn: () => ReportsAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => ReportsAPI.create(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
    },
  });
}

export function useUpdateReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) => ReportsAPI.update(id, data), // Note: ReportsAPI might not have 'update' yet either? 
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.reports.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.reports.detail(variables.id) });
    },
  });
}

export function useDeleteReport() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => ReportsAPI.delete(id),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: queryKeys.reports.all, type: 'active' });
    },
  });
}
