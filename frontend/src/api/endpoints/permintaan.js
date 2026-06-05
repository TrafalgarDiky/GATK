import client from '@/api/client';

const BASE = '/permintaan';

export const permintaanApi = {
  list(params = {}) {
    return client.get(BASE, { params }).then(r => r.data.data);
  },

  getById(id) {
    return client.get(`${BASE}/${id}`).then(r => r.data.data);
  },

  create(body) {
    return client.post(BASE, body).then(r => r.data.data);
  },

  lock(id) {
    return client.post(`${BASE}/${id}/lock`).then(r => r.data.data);
  },

  unlock(id) {
    return client.delete(`${BASE}/${id}/lock`).then(r => r.data.data);
  },

  approve(id) {
    return client.post(`${BASE}/${id}/approve`).then(r => r.data.data);
  },

  reject(id, body) {
    // body: { catatanAdmin: string }
    return client.post(`${BASE}/${id}/reject`, body).then(r => r.data.data);
  },

  cancel(id) {
    // POST /permintaan/:id/cancel — response has no data field
    return client.post(`${BASE}/${id}/cancel`).then(r => r.data);
  },
};
