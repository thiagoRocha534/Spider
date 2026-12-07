import { toast } from 'sonner'
import { ApiError } from '../services/http'

/** Mensagem para a tela: a do backend quando existe, senão o texto de reserva. */
export function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback
}

/**
 * Toast de erro de uma ação. Fica quieto no 401 (o logout forçado já avisa
 * que a sessão expirou) e em requisição cancelada.
 */
export function notifyError(error: unknown, fallback: string) {
  if (error instanceof ApiError && (error.status === 401 || error.isCanceled)) return
  toast.error(errorMessage(error, fallback))
}

/** `campos` do erro 400 como mapa campo -> mensagem; vazio para outros erros. */
export function serverFieldErrors(error: unknown): Record<string, string> {
  return error instanceof ApiError ? error.fieldMap : {}
}
