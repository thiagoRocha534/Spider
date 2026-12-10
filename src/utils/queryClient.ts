import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { authKeys } from '../services/auth'
import { ApiError } from '../services/http'

/** Não adianta repetir erro de cliente (400, 401, 404...) — a resposta não vai mudar. */
function shouldRetry(failureCount: number, error: unknown) {
  if (error instanceof ApiError) {
    if (error.isCanceled) return false
    if (error.status >= 400 && error.status < 500) return false
  }
  return failureCount < 2
}

/**
 * 403: o master pode ter revogado uma permissão agora. Relê o usuário para a
 * tela esconder o que ele não pode mais fazer.
 */
function refreshPermissionsOnForbidden(error: unknown) {
  if (error instanceof ApiError && error.status === 403) {
    void queryClient.invalidateQueries({ queryKey: authKeys.me })
  }
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: refreshPermissionsOnForbidden }),
  mutationCache: new MutationCache({ onError: refreshPermissionsOnForbidden }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: shouldRetry,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
})
