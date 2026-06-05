import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { permintaanApi } from '@/api/endpoints/permintaan'

export function usePermintaanList(params) {
  return useQuery({
    queryKey: ['permintaan', params],
    queryFn: () => permintaanApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function usePermintaanById(id) {
  return useQuery({
    queryKey: ['permintaan', id],
    queryFn: () => permintaanApi.getById(id),
    enabled: !!id,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  })
}

export function useCreatePermintaan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => permintaanApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['permintaan'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'admin'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'staff'] })
    },
  })
}

export function useLockPermintaan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }) => permintaanApi.lock(id),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['permintaan', id], exact: true })
    },
  })
}

export function useUnlockPermintaan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }) => permintaanApi.unlock(id),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['permintaan', id], exact: true })
    },
  })
}

export function useApprovePermintaan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }) => permintaanApi.approve(id),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['permintaan', id], exact: true })
      qc.invalidateQueries({ queryKey: ['permintaan'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'admin'] })
    },
  })
}

export function useRejectPermintaan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }) => permintaanApi.reject(id, body),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['permintaan', id], exact: true })
      qc.invalidateQueries({ queryKey: ['permintaan'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'admin'] })
    },
  })
}

export function useCancelPermintaan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id }) => permintaanApi.cancel(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['permintaan'] })
      qc.invalidateQueries({ queryKey: ['dashboard', 'staff'] })
    },
  })
}
