import type { FormaPagamento, StatusContaPagar, StatusPagamento } from '../services/types'

/** Rótulos em português dos enums da API. */

export const STATUS_PAGAMENTO_LABEL: Record<StatusPagamento, string> = {
  PAGO: 'Pago',
  A_RECEBER: 'A receber',
}

export const STATUS_CONTA_PAGAR_LABEL: Record<StatusContaPagar, string> = {
  PAGO: 'Pago',
  PENDENTE: 'Pendente',
  VENCIDO: 'Vencido',
}

export const FORMA_PAGAMENTO_LABEL: Record<FormaPagamento, string> = {
  PIX: 'PIX',
  DINHEIRO: 'Dinheiro',
  CREDITO: 'Crédito',
  BOLETO: 'Boleto',
}

export const FORMAS_PAGAMENTO: FormaPagamento[] = ['PIX', 'DINHEIRO', 'CREDITO', 'BOLETO']

/** "#12": como OS e orçamento aparecem na tela. `numero` é sempre o `id`. */
export function formatNumero(numero: number | null | undefined) {
  return numero ? `#${numero}` : '—'
}
