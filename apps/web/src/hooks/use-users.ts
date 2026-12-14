import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AdminUpdateUserInput, CreateUserInput, UserDto } from '@bookshelf/shared'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'

export function useUsers() {
  return useQuery({ queryKey: queryKeys.users, queryFn: () => api.get<UserDto[]>('/users') })
}

export function useUser(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.user(id ?? 0),
    queryFn: () => api.get<UserDto>(`/users/${id}`),
    enabled: !!id,
  })
}

export function useCreateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateUserInput) => api.post<UserDto>('/users', input),
    onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.users }),
  })
}

/** Admin: rename, reset password, or toggle the admin flag. */
export function useAdminUpdateUser() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: AdminUpdateUserInput & { id: number }) =>
      api.patch<UserDto>(`/users/${id}`, input),
    onSuccess: (user) => {
      void qc.invalidateQueries({ queryKey: queryKeys.users })
      const me = qc.getQueryData<UserDto | null>(queryKeys.me)
      // Changing your own admin flag changes what you can see.
      if (me?.id === user.id) qc.setQueryData(queryKeys.me, user)
    },
  })
}
