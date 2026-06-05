import client from '@/api/client'

export const barangApi = {
  /**
   * GET /barang
   * @param {{ page?: number, limit?: number, search?: string, lowStock?: boolean }} params
   * @returns {{ data: Barang[], meta: { page, limit, total, totalPages } }}
   */
  list: (params = {}) =>
    client.get('/barang', { params }).then(r => r.data.data),

  /**
   * GET /barang/:id
   * @returns {Barang}
   */
  getById: (id) =>
    client.get(`/barang/${id}`).then(r => r.data.data),

  /**
   * POST /barang
   * Body: { kodeBarang, namaBarang, deskripsi?, satuan, stok, stokMinimum }
   * @returns {Barang}
   */
  create: (body) =>
    client.post('/barang', body).then(r => r.data.data),

  /**
   * PATCH /barang/:id
   * Body (partial): { namaBarang?, deskripsi?, satuan?, stokMinimum? }
   * kodeBarang and stok are IMMUTABLE — never include them here.
   * @returns {Barang}
   */
  update: (id, body) =>
    client.patch(`/barang/${id}`, body).then(r => r.data.data),

  /**
   * DELETE /barang/:id
   * 409 BARANG_IN_USE if still referenced.
   */
  remove: (id) =>
    client.delete(`/barang/${id}`).then(r => r.data),

  /**
   * POST /barang/:id/image
   * Multipart field: image (jpg/jpeg/png, max 5MB)
   * @returns {Barang}
   */
  uploadImage: (id, file) => {
    const form = new FormData()
    form.append('image', file)
    return client
      .post(`/barang/${id}/image`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(r => r.data.data)
  },
}
