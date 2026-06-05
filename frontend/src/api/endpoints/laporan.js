import client from '@/api/client'

export const laporanApi = {
  pengeluaran: (params = {}) =>
    client.get('/laporan/pengeluaran', { params }).then(r => r.data.data),

  stok: (params = {}) =>
    client.get('/laporan/stok', { params }).then(r => r.data.data),

  mutasi: (params = {}) =>
    client.get('/laporan/stok/mutasi', { params }).then(r => r.data.data),
}
