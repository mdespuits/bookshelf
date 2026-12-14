import { QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from './api'
import { queryKeys } from './query-keys'

export function createQueryClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        // Session expired mid-use: drop the cached user so the app shows the login screen.
        if (error instanceof ApiError && error.status === 401) client.setQueryData(queryKeys.me, null)
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
        refetchOnWindowFocus: true,
      },
    },
  })
  return client
}
