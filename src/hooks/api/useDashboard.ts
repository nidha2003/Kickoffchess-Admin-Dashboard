import { useQuery } from '@tanstack/react-query';
import { DashboardAPI } from '@/services/api';
import { queryKeys } from './queryKeys';
import { DashboardStats } from '@/types/api';

export function useDashboardStats() {
  return useQuery<DashboardStats>({
    queryKey: queryKeys.dashboard.stats,
    queryFn: () => DashboardAPI.getStats(),
  });
}
