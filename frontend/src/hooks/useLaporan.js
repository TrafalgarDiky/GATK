import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { laporanApi } from '@/api/endpoints/laporan'

export function useLaporanPengeluaran(params) {
  return useQuery({
    queryKey: ['laporan', 'pengeluaran', params],
    queryFn: () => laporanApi.pengeluaran(params),
    placeholderData: keepPreviousData,
  })
}

export function useLaporanStok(params) {
  return useQuery({
    queryKey: ['laporan', 'stok', params],
    queryFn: () => laporanApi.stok(params),
    placeholderData: keepPreviousData,
  })
}

export function useLaporanMutasi(params) {
  return useQuery({
    queryKey: ['laporan', 'mutasi', params],
    queryFn: () => laporanApi.mutasi(params),
    placeholderData: keepPreviousData,
  })
}
