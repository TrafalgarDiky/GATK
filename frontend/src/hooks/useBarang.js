import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { barangApi } from '@/api/endpoints/barang'

/**
 * Paginated list. params = { page, limit, search, lowStock }
 * keepPreviousData prevents table flicker on page/search change.
 */
export function useBarangList(params) {
  return useQuery({
    queryKey: ['barang', params],
    queryFn: () => barangApi.list(params),
    placeholderData: keepPreviousData,
  })
}

/**
 * Single barang by id. Only runs when id is truthy.
 */
export function useBarangById(id) {
  return useQuery({
    queryKey: ['barang', id],
    queryFn: () => barangApi.getById(id),
    enabled: !!id,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  })
}

/**
 * Create barang.
 * Invalidates full ['barang'] prefix — list needs refresh.
 */
export function useCreateBarang() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => barangApi.create(body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['barang'] })
    },
  })
}

/**
 * Update barang (partial: namaBarang, deskripsi, satuan, stokMinimum).
 * Variables: { id, body }
 * Invalidates full ['barang'] prefix — detail + list both contain updated fields.
 */
export function useUpdateBarang() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }) => barangApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['barang'] })
    },
  })
}

/**
 * Delete barang.
 * Invalidates full ['barang'] prefix — list needs refresh.
 * Caller must handle 409 BARANG_IN_USE.
 */
export function useDeleteBarang() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => barangApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['barang'] })
    },
  })
}

/**
 * Upload gambar barang.
 * Variables: { id, file }
 * Invalidates ['barang', id] exact only — list does not display images.
 */
export function useUploadBarangImage() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, file }) => barangApi.uploadImage(id, file),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['barang', id], exact: true })
    },
  })
}
