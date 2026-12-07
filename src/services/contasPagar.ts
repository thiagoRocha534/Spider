import { getPage, request } from './http'
import type { FormaPagamento, IsoDate, StatusContaPagar } from './types'

export type ContaPagar = {
  id: number
  notaProduto: string
  formaPagamento: FormaPagamento
  valorFatura: number
  titulo: string
  descricao: string | null
  dataVencimento: IsoDate
  dataPagamento: IsoDate | null
  valorPago: number | null
  status: StatusContaPagar
}

export type ContaPagarInput = Omit<ContaPagar, 'id' | 'status'>

export type ListContasPagarParams = {
  busca?: string
  status?: StatusContaPagar | ''
  /** Período do vencimento, inclusive. */
  de?: IsoDate
  ate?: IsoDate
  page: number
  size: number
}

export const contasPagarKeys = {
  all: ['contas-a-pagar'] as const,
  list: (params: ListContasPagarParams) => ['contas-a-pagar', 'list', params] as const,
}

export function listContasPagar(params: ListContasPagarParams, signal?: AbortSignal) {
  return getPage<ContaPagar>('/contas-a-pagar', params, signal)
}

export function getContaPagar(id: number, signal?: AbortSignal) {
  return request<ContaPagar>(`/contas-a-pagar/${id}`, { signal })
}

export function createContaPagar(body: ContaPagarInput) {
  return request<ContaPagar>('/contas-a-pagar', { method: 'POST', body })
}

/** Para pagar, envie `dataPagamento` e `valorPago`; o status é recalculado. */
export function updateContaPagar(id: number, body: ContaPagarInput) {
  return request<ContaPagar>(`/contas-a-pagar/${id}`, { method: 'PUT', body })
}

export function deleteContaPagar(id: number) {
  return request<void>(`/contas-a-pagar/${id}`, { method: 'DELETE' })
}

export function toContaPagarInput(conta: ContaPagar): ContaPagarInput {
  return {
    notaProduto: conta.notaProduto,
    formaPagamento: conta.formaPagamento,
    valorFatura: conta.valorFatura,
    titulo: conta.titulo,
    descricao: conta.descricao,
    dataVencimento: conta.dataVencimento,
    dataPagamento: conta.dataPagamento,
    valorPago: conta.valorPago,
  }
}

/**
 * Mesma regra do backend, para mostrar o status enquanto o formulário é
 * preenchido. Pago parcial continua PENDENTE (mesmo depois do vencimento).
 */
export function computeStatusContaPagar(
  conta: Pick<ContaPagar, 'valorFatura' | 'dataVencimento' | 'dataPagamento' | 'valorPago'>,
  hoje: IsoDate,
): StatusContaPagar {
  if (conta.dataPagamento && conta.valorPago !== null && conta.valorPago >= conta.valorFatura) {
    return 'PAGO'
  }
  if (!conta.dataPagamento && conta.dataVencimento && conta.dataVencimento < hoje) return 'VENCIDO'
  return 'PENDENTE'
}
