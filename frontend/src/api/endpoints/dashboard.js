import client from '@/api/client'

export const dashboardApi = {
  admin: () => client.get('/dashboard/admin').then(r => r.data.data),
  staff: () => client.get('/dashboard/staff').then(r => r.data.data),
}
