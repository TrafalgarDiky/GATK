import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { stokApi } from '@/api/endpoints/stok'

export function useStokMasukList(params) {
  return useQuery({
    queryKey: ['stok', 'masuk', params],
    queryFn: () => stokApi.listMasuk(params),
    placeholderData: keepPreviousData,
  })
}

export function useStokLogList(params) {
  return useQuery({
    queryKey: ['stok', 'log', params],
    queryFn: () => stokApi.listLog(params),
    placeholderData: keepPreviousData,
  })
}

export function useAddStokMasuk() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => stokApi.addMasuk(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stok'] })
      qc.invalidateQueries({ queryKey: ['barang'] })
    },
  })
}

export function usePenyesuaianStok() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => stokApi.penyesuaian(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['stok'] })
      qc.invalidateQueries({ queryKey: ['barang'] })
    },
  })
}
