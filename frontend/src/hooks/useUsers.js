import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { usersApi } from '@/api/endpoints/users'

export function useUsers(params) {
  return useQuery({
    queryKey: ['users', params],
    queryFn: () => usersApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useUserById(id) {
  return useQuery({
    queryKey: ['users', id],
    queryFn: () => usersApi.getById(id),
    enabled: !!id,
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (body) => usersApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }) => usersApi.update(id, body),
    onSuccess: (_, { id }) => {
      qc.invalidateQueries({ queryKey: ['users', id], exact: true })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

export function useDeleteUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => usersApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  })
}

export function useVerifyUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => usersApi.verify(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['users', id], exact: true })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

export function useRejectUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => usersApi.reject(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['users', id], exact: true })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}

export function useResetPassword() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => usersApi.resetPassword(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['users', id], exact: true })
    },
  })
}

export function useDeactivateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id) => usersApi.deactivate(id),
    onSuccess: (_, id) => {
      qc.invalidateQueries({ queryKey: ['users', id], exact: true })
      qc.invalidateQueries({ queryKey: ['users'] })
    },
  })
}
