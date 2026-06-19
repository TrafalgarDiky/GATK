import client from '@/api/client'

export const dashboardApi = {
  admin: (days) => client.get('/dashboard/admin', { params: { days } }).then(r => r.data.data),
  staff: () => client.get('/dashboard/staff').then(r => r.data.data),
}
