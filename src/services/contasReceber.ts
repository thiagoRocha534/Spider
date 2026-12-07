import type { Atendimento } from './atendimentos'
import { getPage } from './http'
import type { IsoDate, StatusPagamento } from './types'

/** Conta a receber = atendimento (OS) filtrado pelo status de pagamento. */
export type ContaReceber = Atendimento

export type ListContasReceberParams = {
  busca?: string
  cliente?: string
  /** O backend só aceita estes dois; sem status, vale A_RECEBER. */
  status: StatusPagamento
  /** Período da data do serviço, inclusive. */
  de?: IsoDate
  ate?: IsoDate
  page: number
  size: number
}

export const contasReceberKeys = {
  all: ['contas-a-receber'] as const,
  list: (params: ListContasReceberParams) => ['contas-a-receber', params] as const,
}

export function listContasReceber(params: ListContasReceberParams, signal?: AbortSignal) {
  return getPage<ContaReceber>('/contas-a-receber', params, signal)
}
