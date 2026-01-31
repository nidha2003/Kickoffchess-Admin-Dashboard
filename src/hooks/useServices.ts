'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ServicesAPI } from '@/services/api';
import type { QueryParams } from '@/types/api';

export const servicesKeys = {
  all: ['services'] as const,
  lists: () => [...servicesKeys.all, 'list'] as const,
  list: (filters: QueryParams) => [...servicesKeys.lists(), filters] as const,
  details: () => [...servicesKeys.all, 'detail'] as const,
  detail: (id: string) => [...servicesKeys.details(), id] as const,
};

export function useServices(filters: QueryParams = {}) {
  return useQuery({
    queryKey: servicesKeys.list(filters),
    queryFn: () => ServicesAPI.list(filters),
  });
}

export function useService(id: string) {
  return useQuery({
    queryKey: servicesKeys.detail(id),
    queryFn: () => ServicesAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: unknown) => ServicesAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: servicesKeys.lists() });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) => 
      ServicesAPI.update(id, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: servicesKeys.detail(variables.id) });
      queryClient.invalidateQueries({ queryKey: servicesKeys.lists() });
    },
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => ServicesAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: servicesKeys.all });
    },
  });
}
