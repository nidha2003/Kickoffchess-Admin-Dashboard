import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query';
import { EmployeesAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { Employee, EmployeeFilters, PaginatedResponse } from '@/types/api';

export function useEmployees(params?: EmployeeFilters) {
  return useQuery<PaginatedResponse<Employee>>({
    queryKey: queryKeys.employees.list(params),
    queryFn: () => EmployeesAPI.list(params),
    placeholderData: keepPreviousData,
  });
}

export function useEmployee(id: string) {
  return useQuery<Employee>({
    queryKey: queryKeys.employees.detail(id),
    queryFn: () => EmployeesAPI.get(id),
    enabled: !!id,
  });
}

export function useCreateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: unknown) => EmployeesAPI.create(data),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
    },
  });
}

export function useUpdateEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: unknown }) => 
      EmployeesAPI.update(id, data),
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
      await queryClient.invalidateQueries({ queryKey: queryKeys.employees.detail(variables.id) });
    },
  });
}

export function useDeleteEmployee() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => EmployeesAPI.delete(id),
    onSuccess: async () => {
      await queryClient.refetchQueries({ queryKey: queryKeys.employees.all, type: 'active' });
    },
  });
}
