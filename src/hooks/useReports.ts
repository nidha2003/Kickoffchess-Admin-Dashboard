'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ReportsAPI } from '@/services/api';
import type { ReportFilters } from '@/types/api';

export const reportsKeys = {
  all: ['reports'] as const,
  lists: () => [...reportsKeys.all, 'list'] as const,
  list: (filters: ReportFilters) => [...reportsKeys.lists(), filters] as const,
  details: () => [...reportsKeys.all, 'detail'] as const,
  detail: (id: string) => [...reportsKeys.details(), id] as const,
};

export function useReports(filters: ReportFilters = {}) {
  return useQuery({
    queryKey: reportsKeys.list(filters),
    queryFn: () => ReportsAPI.list(filters),
  });
}

export function useReport(id: string) {
  return useQuery({
    queryKey: reportsKeys.detail(id),
    queryFn: () => ReportsAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => ReportsAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportsKeys.lists() });
    },
  });
}

export function useDeleteReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ReportsAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reportsKeys.all });
    },
  });
}
