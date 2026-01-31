'use client';

import { useQuery } from '@tanstack/react-query';
import { DashboardAPI } from '@/services/api';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  stats: () => [...dashboardKeys.all, 'stats'] as const,
};

export function useDashboardStats() {
  return useQuery({
    queryKey: dashboardKeys.stats(),
    queryFn: () => DashboardAPI.getStats(),
    refetchInterval: 5 * 60 * 1000, // Refetch every 5 minutes
  });
}
