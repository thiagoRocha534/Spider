import { getPage, request } from './http'
import type { ClienteVeiculo, IsoDate, ItemInput, ItemSnapshot, StatusPagamento } from './types'

/** Atendimento = ordem de serviço. `numero` é sempre igual ao `id`. */
export type Atendimento = ClienteVeiculo & {
  id: number
  numero: number
  statusPagamento: StatusPagamento
  dataServico: IsoDate
  desconto: number
  descricaoServico: string | null
  valorServico: number
  valorProdutos: number
  /** valorProdutos + valorServico - desconto */
  valorTotal: number
  itens: ItemSnapshot[]
  /** Alertas de estoque da última gravação (só no POST/PUT). */
  avisos: string[]
}

export type AtendimentoInput = ClienteVeiculo & {
  statusPagamento: StatusPagamento
  dataServico: IsoDate
  desconto: number
  valorServico: number
  descricaoServico: string | null
  itens: ItemInput[]
}

export type ListAtendimentosParams = {
  busca?: string
  placa?: string
  status?: StatusPagamento | ''
  page: number
  size: number
}

export const atendimentoKeys = {
  all: ['atendimentos'] as const,
  list: (params: ListAtendimentosParams) => ['atendimentos', 'list', params] as const,
  detail: (id: number) => ['atendimentos', 'detail', id] as const,
}

/** Ordem fixa do backend: id DESC (mais recentes primeiro). */
export function listAtendimentos(params: ListAtendimentosParams, signal?: AbortSignal) {
  return getPage<Atendimento>('/atendimentos', params, signal)
}

export function getAtendimento(id: number, signal?: AbortSignal) {
  return request<Atendimento>(`/atendimentos/${id}`, { signal })
}

/** Baixa o estoque dos itens; o que faltar zera o produto e volta em `avisos`. */
export function createAtendimento(body: AtendimentoInput) {
  return request<Atendimento>('/atendimentos', { method: 'POST', body })
}

/** Ajusta o estoque pela diferença de quantidade de cada item. */
export function updateAtendimento(id: number, body: AtendimentoInput) {
  return request<Atendimento>(`/atendimentos/${id}`, { method: 'PUT', body })
}

/** Devolve ao estoque os itens da OS. */
export function deleteAtendimento(id: number) {
  return request<void>(`/atendimentos/${id}`, { method: 'DELETE' })
}

/** Converte a resposta da API de volta no corpo do PUT, sem mudar nada. */
export function toAtendimentoInput(atendimento: Atendimento): AtendimentoInput {
  return {
    cliente: atendimento.cliente,
    cpf: atendimento.cpf,
    endereco: atendimento.endereco,
    telefone: atendimento.telefone,
    veiculo: atendimento.veiculo,
    cor: atendimento.cor,
    placa: atendimento.placa,
    observacao: atendimento.observacao,
    statusPagamento: atendimento.statusPagamento,
    dataServico: atendimento.dataServico,
    desconto: atendimento.desconto,
    valorServico: atendimento.valorServico,
    descricaoServico: atendimento.descricaoServico,
    itens: atendimento.itens.map((item) => ({
      produtoId: item.produtoId,
      quantidade: item.quantidade,
    })),
  }
}

/**
 * Quita uma OS: não existe rota de baixa, então relê o atendimento e o
 * regrava com `statusPagamento: PAGO`. Os mesmos itens não mexem no estoque.
 */
export async function marcarAtendimentoComoPago(id: number) {
  const atual = await getAtendimento(id)
  return updateAtendimento(id, { ...toAtendimentoInput(atual), statusPagamento: 'PAGO' })
}
