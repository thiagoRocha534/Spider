/**
 * A API trabalha com reais (decimais); os formulários guardam centavos (inteiros),
 * para as contas não sofrerem com ponto flutuante e a máscara ficar só na exibição.
 */

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

/** 19.9 -> 1990. `Math.round`: 19.9 * 100 dá 1989.9999... em ponto flutuante. */
export function toCents(reais: number | null | undefined) {
  return Math.round((reais ?? 0) * 100)
}

/** 1990 -> 19.9 */
export function toReais(cents: number) {
  return cents / 100
}

/** Centavos em texto (estado do formulário) -> reais para a API. Vazio = 0. */
export function centsTextToReais(cents: string) {
  return Number(cents || 0) / 100
}

/** Reais (como a API devolve) -> "R$ 19,90". */
export function formatBRL(reais: number | null | undefined) {
  return brl.format(reais ?? 0)
}

/** Centavos -> "R$ 19,90". */
export function formatCents(cents: number) {
  return brl.format(cents / 100)
}
