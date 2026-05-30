import client from '../client'

export const authApi = {
  login: (email, password) =>
    client.post('/auth/login', { email, password }).then((r) => r.data.data),

  register: (data) =>
    client.post('/auth/register', data).then((r) => r.data.data),

  logout: () =>
    client.post('/auth/logout').then((r) => r.data),

  me: () =>
    client.get('/auth/me').then((r) => r.data.data),

  // Returns { accessToken } only — no refresh token rotation
  refresh: (refreshToken) =>
    client.post('/auth/refresh', { refreshToken }).then((r) => r.data.data),

  // Body: { currentPassword, newPassword }
  // Returns message only — no new tokens, user must re-login after
  changePassword: (currentPassword, newPassword) =>
    client.post('/auth/change-password', { currentPassword, newPassword }).then((r) => r.data),
}
