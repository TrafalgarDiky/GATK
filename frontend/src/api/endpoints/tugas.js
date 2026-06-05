import client from '@/api/client'

export const tugasApi = {
  monitoring: (params = {}) =>
    client.get('/tugas/monitoring', { params }).then(r => r.data.data),

  getById: (id) =>
    client.get(`/tugas/${id}`).then(r => r.data.data),
}
