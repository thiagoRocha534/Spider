import { atom } from 'jotai'
import type { StatusContaPagar, StatusPagamento } from '../services/types'

/**
 * Filtros e página de cada listagem. Ficam em atoms globais, e não no state
 * da página, para sobreviverem à navegação: abrir uma OS e voltar mantém a
 * busca e a página onde o usuário estava.
 *
 * Texto vazio = filtro desligado (o parâmetro nem vai na URL).
 */

export type AtendimentosFilters = {
  busca: string
  placa: string
  status: StatusPagamento | ''
  page: number
}

export const atendimentosFiltersAtom = atom<AtendimentosFilters>({
  busca: '',
  placa: '',
  status: '',
  page: 0,
})

export type ContasReceberFilters = {
  busca: string
  cliente: string
  status: StatusPagamento
  de: string
  ate: string
  page: number
}

export const contasReceberFiltersAtom = atom<ContasReceberFilters>({
  busca: '',
  cliente: '',
  status: 'A_RECEBER',
  de: '',
  ate: '',
  page: 0,
})

export type ContasPagarFilters = {
  busca: string
  status: StatusContaPagar | ''
  de: string
  ate: string
  page: number
}

export const contasPagarFiltersAtom = atom<ContasPagarFilters>({
  busca: '',
  status: '',
  de: '',
  ate: '',
  page: 0,
})

export type OrcamentosFilters = {
  busca: string
  placa: string
  de: string
  ate: string
  page: number
}

export const orcamentosFiltersAtom = atom<OrcamentosFilters>({
  busca: '',
  placa: '',
  de: '',
  ate: '',
  page: 0,
})

export type ProdutosFilters = {
  busca: string
  page: number
}

export const produtosFiltersAtom = atom<ProdutosFilters>({ busca: '', page: 0 })
