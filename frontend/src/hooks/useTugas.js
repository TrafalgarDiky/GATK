import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { tugasApi } from '@/api/endpoints/tugas'

export function useTugasMonitoring(params) {
  return useQuery({
    queryKey: ['tugas', 'monitoring', params],
    queryFn: () => tugasApi.monitoring(params),
    placeholderData: keepPreviousData,
  })
}

export function useTugasById(id) {
  return useQuery({
    queryKey: ['tugas', id],
    queryFn: () => tugasApi.getById(id),
    enabled: !!id,
  })
}
