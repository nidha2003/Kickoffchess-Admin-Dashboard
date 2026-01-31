import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { SettingsAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { Settings } from '@/types/api';

export function useSettings() {
  return useQuery<Settings>({
    queryKey: queryKeys.settings.all,
    queryFn: () => SettingsAPI.get(),
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Partial<Settings>) => SettingsAPI.update(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.settings.all });
    },
  });
}
