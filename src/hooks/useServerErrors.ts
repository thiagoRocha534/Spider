import { useState } from 'react'
import { ApiError } from '../services/http'

/**
 * Erros devolvidos pelo backend ao salvar um formulário:
 * - `fields`: os `campos` do 400 de validação, por nome do campo do DTO;
 * - `message`: erro de regra sem campo (CPF inválido, desconto acima do total,
 *   conflito...), para mostrar no próprio formulário além do toast.
 *
 * O erro de um campo some assim que a pessoa mexe nele.
 */
export function useServerErrors() {
  const [fields, setFields] = useState<Record<string, string>>({})
  const [message, setMessage] = useState<string | null>(null)

  function capture(error: unknown) {
    if (!(error instanceof ApiError) || error.isCanceled || error.status === 401) return
    setFields(error.fieldMap)
    setMessage(error.fields.length > 0 ? null : error.message)
  }

  function clearField(name: string) {
    setMessage(null)
    setFields((current) => {
      if (!(name in current)) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  function reset() {
    setFields({})
    setMessage(null)
  }

  return { fields, message, capture, clearField, reset }
}
