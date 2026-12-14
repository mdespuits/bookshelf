import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { LoginInput, UpdateMeInput, UserDto } from '@bookshelf/shared'
import { api, ApiError } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'

/** The logged-in user, or null when logged out. */
export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: async () => {
      try {
        return await api.get<UserDto>('/auth/me')
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) return null
        throw e
      }
    },
    staleTime: 5 * 60_000,
  })
}

export function useLogin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: LoginInput) => api.post<UserDto>('/auth/login', input),
    onSuccess: (user) => {
      // Drop the previous person's cached data but keep the `me` query that the login gate watches.
      dropAllExceptMe(qc)
      qc.setQueryData(queryKeys.me, user)
    },
  })
}

export function useLogout() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSettled: () => {
      dropAllExceptMe(qc)
      qc.setQueryData(queryKeys.me, null)
    },
  })
}

export function useUpdateMe() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: UpdateMeInput) => api.patch<UserDto>('/users/me', input),
    onSuccess: (user) => {
      qc.setQueryData(queryKeys.me, user)
      void qc.invalidateQueries({ queryKey: queryKeys.users })
    },
  })
}

function dropAllExceptMe(qc: QueryClient) {
  qc.removeQueries({ predicate: (q) => q.queryKey[0] !== queryKeys.me[0] })
}
