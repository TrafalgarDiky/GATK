import client from '@/api/client'

export const stokApi = {
  listMasuk: (params = {}) =>
    client.get('/stok/masuk', { params }).then(r => r.data.data),

  addMasuk: (body) =>
    client.post('/stok/masuk', body).then(r => r.data.data),

  listLog: (params = {}) =>
    client.get('/stok/log', { params }).then(r => r.data.data),

  penyesuaian: (body) =>
    client.post('/stok/penyesuaian', body).then(r => r.data.data),
}
