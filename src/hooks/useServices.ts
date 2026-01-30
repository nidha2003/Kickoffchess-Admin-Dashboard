'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { QueryParams } from '@/types/api';

// Services API placeholder - will be added to api.ts
const ServicesAPI = {
  list: (params?: QueryParams) => fetch(`${process.env.NEXT_PUBLIC_API_URL}/services${buildQuery(params)}`).then(r => r.json()),
  get: (id: string) => fetch(`${process.env.NEXT_PUBLIC_API_URL}/services/${id}`).then(r => r.json()),
  create: (data: any) => fetch(`${process.env.NEXT_PUBLIC_API_URL}/services`, { method: 'POST', body: JSON.stringify(data) }).then(r => r.json()),
  update: (id: string, data: any) => fetch(`${process.env.NEXT_PUBLIC_API_URL}/services/${id}`, { method: 'PUT', body: JSON.stringify(data) }).then(r => r.json()),
  delete: (id: string) => fetch(`${process.env.NEXT_PUBLIC_API_URL}/services/${id}`, { method: 'DELETE' }),
};

function buildQuery(params?: Record<string, any>) {
  if (!params) return '';
  const query = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') query.append(k, String(v));
  });
  return query.toString() ? `?${query.toString()}` : '';
}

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
    mutationFn: (data: any) => ServicesAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: servicesKeys.lists() });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => ServicesAPI.update(id, data),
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
