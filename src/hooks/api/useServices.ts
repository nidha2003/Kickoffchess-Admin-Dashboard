import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { ServicesAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { Service, QueryParams, PaginatedResponse } from '@/types/api';

export function useServices(params?: QueryParams) {
  return useQuery<PaginatedResponse<Service>>({
    queryKey: queryKeys.services.list(params),
    queryFn: () => ServicesAPI.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useService(id: string) {
  return useQuery<Service>({
    queryKey: queryKeys.services.detail(id),
    queryFn: () => ServicesAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => ServicesAPI.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}

export function useUpdateService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) => 
      ServicesAPI.update(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.services.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.services.detail(variables.id) });
    },
  });
}

export function useDeleteService() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => ServicesAPI.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.services.all });
    },
  });
}
