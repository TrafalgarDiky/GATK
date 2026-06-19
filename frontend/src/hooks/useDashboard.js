import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/api/endpoints/dashboard'

export function useAdminDashboard(days = 7) {
  return useQuery({
    queryKey: ['dashboard', 'admin', days],
    queryFn: () => dashboardApi.admin(days),
  })
}

export function useStaffDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'staff'],
    queryFn: dashboardApi.staff,
  })
}
