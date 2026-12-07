import type { Atendimento } from '../../services/atendimentos'
import type { Orcamento } from '../../services/orcamentos'
import type { ItemSnapshot, StatusPagamento } from '../../services/types'

/**
 * Documento impresso da oficina: ordem de serviço (atendimento) ou orçamento.
 * Os dois têm o mesmo corpo (cliente, veículo, produtos, serviço, totais), então
 * um único modelo alimenta o PDF e a pré-visualização em HTML.
 */
export type ServiceDocumentKind = 'os' | 'orcamento'

export type ServiceDocumentItem = {
  key: string
  codigo: string
  descricao: string
  quantidade: number
  /** Em reais. */
  valorUnitario: number
  subtotal: number
}

export type ServiceDocument = {
  kind: ServiceDocumentKind
  numero: number
  /** Data do serviço (OS) ou do orçamento, em AAAA-MM-DD. */
  data: string
  cliente: string
  cpf: string
  telefone: string
  endereco: string
  veiculo: string
  cor: string
  placa: string
  observacao: string
  itens: ServiceDocumentItem[]
  descricaoServico: string
  valorServico: number
  valorProdutos: number
  /** Sempre 0 no orçamento. */
  desconto: number
  valorTotal: number
  /** Só na OS. */
  statusPagamento: StatusPagamento | null
}

export const DOCUMENT_TITLE: Record<ServiceDocumentKind, string> = {
  os: 'ORDEM DE SERVIÇO',
  orcamento: 'ORÇAMENTO',
}

function toItems(itens: ItemSnapshot[]): ServiceDocumentItem[] {
  return itens.map((item) => ({
    key: String(item.id),
    codigo: item.codigo ?? '',
    descricao: item.descricaoProduto || item.codigo || `Produto ${item.produtoId}`,
    quantidade: item.quantidade,
    valorUnitario: item.valorUnitario,
    subtotal: item.subtotal,
  }))
}

export function documentFromAtendimento(atendimento: Atendimento): ServiceDocument {
  return {
    kind: 'os',
    numero: atendimento.numero,
    data: atendimento.dataServico,
    cliente: atendimento.cliente,
    cpf: atendimento.cpf,
    telefone: atendimento.telefone,
    endereco: atendimento.endereco ?? '',
    veiculo: atendimento.veiculo,
    cor: atendimento.cor ?? '',
    placa: atendimento.placa,
    observacao: atendimento.observacao ?? '',
    itens: toItems(atendimento.itens),
    descricaoServico: atendimento.descricaoServico ?? '',
    valorServico: atendimento.valorServico,
    valorProdutos: atendimento.valorProdutos,
    desconto: atendimento.desconto,
    valorTotal: atendimento.valorTotal,
    statusPagamento: atendimento.statusPagamento,
  }
}

export function documentFromOrcamento(orcamento: Orcamento): ServiceDocument {
  return {
    kind: 'orcamento',
    numero: orcamento.numero,
    data: orcamento.dataOrcamento,
    cliente: orcamento.cliente,
    cpf: orcamento.cpf,
    telefone: orcamento.telefone,
    endereco: orcamento.endereco ?? '',
    veiculo: orcamento.veiculo,
    cor: orcamento.cor ?? '',
    placa: orcamento.placa,
    observacao: orcamento.observacao ?? '',
    itens: toItems(orcamento.itens),
    descricaoServico: orcamento.descricaoServico ?? '',
    valorServico: orcamento.valorServico,
    valorProdutos: orcamento.valorProdutos,
    desconto: 0,
    valorTotal: orcamento.valorTotal,
    statusPagamento: null,
  }
}

/** Nome do arquivo: "ordem-servico-12-ABC1D23.pdf". */
export function documentFileName(doc: ServiceDocument) {
  const prefix = doc.kind === 'os' ? 'ordem-servico' : 'orcamento'
  return `${prefix}-${doc.numero}${doc.placa ? `-${doc.placa}` : ''}.pdf`
}
