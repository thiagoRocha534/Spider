import { getPage, request } from './http'
import type { ClienteVeiculo, IsoDate, ItemInput, ItemSnapshot } from './types'

/** `numero` é sempre igual ao `id`. Orçamento nunca mexe no estoque. */
export type Orcamento = ClienteVeiculo & {
  id: number
  numero: number
  dataOrcamento: IsoDate
  descricaoServico: string | null
  valorServico: number
  valorProdutos: number
  valorTotal: number
  itens: ItemSnapshot[]
}

export type OrcamentoInput = ClienteVeiculo & {
  dataOrcamento: IsoDate
  descricaoServico: string | null
  valorServico: number
  itens: ItemInput[]
}

export type ListOrcamentosParams = {
  busca?: string
  placa?: string
  de?: IsoDate
  ate?: IsoDate
  page: number
  size: number
}

export const orcamentoKeys = {
  all: ['orcamentos'] as const,
  list: (params: ListOrcamentosParams) => ['orcamentos', 'list', params] as const,
  detail: (id: number) => ['orcamentos', 'detail', id] as const,
}

export function listOrcamentos(params: ListOrcamentosParams, signal?: AbortSignal) {
  return getPage<Orcamento>('/orcamentos', params, signal)
}

export function getOrcamento(id: number, signal?: AbortSignal) {
  return request<Orcamento>(`/orcamentos/${id}`, { signal })
}

export function createOrcamento(body: OrcamentoInput) {
  return request<Orcamento>('/orcamentos', { method: 'POST', body })
}

/** Ao salvar, o backend refaz os itens com o preço atual de cada produto. */
export function updateOrcamento(id: number, body: OrcamentoInput) {
  return request<Orcamento>(`/orcamentos/${id}`, { method: 'PUT', body })
}

export function deleteOrcamento(id: number) {
  return request<void>(`/orcamentos/${id}`, { method: 'DELETE' })
}
