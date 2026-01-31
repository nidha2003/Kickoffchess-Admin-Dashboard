'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SettingsAPI } from '@/services/api';

export const settingsKeys = {
  all: ['settings'] as const,
  current: () => [...settingsKeys.all, 'current'] as const,
};

export function useSettings() {
  return useQuery({
    queryKey: settingsKeys.current(),
    queryFn: () => SettingsAPI.get(),
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => SettingsAPI.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.current() });
    },
  });
}
