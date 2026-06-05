import client from '@/api/client'

export const usersApi = {
  list: (params = {}) =>
    client.get('/users', { params }).then(r => r.data.data),

  getById: (id) =>
    client.get(`/users/${id}`).then(r => r.data.data),

  create: (body) =>
    client.post('/users', body).then(r => r.data.data),

  update: (id, body) =>
    client.patch(`/users/${id}`, body).then(r => r.data.data),

  remove: (id) =>
    client.delete(`/users/${id}`).then(r => r.data),

  verify: (id) =>
    client.post(`/users/${id}/verify`).then(r => r.data.data),

  reject: (id) =>
    client.post(`/users/${id}/reject`).then(r => r.data.data),

  resetPassword: (id) =>
    client.post(`/users/${id}/reset-password`).then(r => r.data.data),

  deactivate: (id) =>
    client.post(`/users/${id}/deactivate`).then(r => r.data.data),
}
