import type { Produto } from '../../services/produtos'
import type { ClienteVeiculo, ItemInput, ItemSnapshot } from '../../services/types'
import { normalizePlate, onlyDigits } from '../../utils/masks'
import { toCents } from '../../utils/money'
import { stockOf } from '../../utils/stock'

/*
 * Pedaços comuns aos formulários de ordem de serviço e de orçamento: dados do
 * cliente e do veículo e a lista de produtos. Tudo texto, como o input entrega;
 * CPF, telefone e CEP só com dígitos, para as máscaras não irem para o payload.
 */

export type CustomerValues = {
  cliente: string
  cpf: string
  telefone: string
  /** Só para buscar o endereço; não é enviado à API. */
  cep: string
  endereco: string
  veiculo: string
  cor: string
  placa: string
}

export type CustomerField = keyof CustomerValues
export type CustomerErrors = Partial<Record<CustomerField, string>>

/** Uma linha da lista de produtos. */
export type ItemRow = {
  /** Identidade só do front, para a lista do React. */
  key: string
  produtoId: number
  codigo: string
  descricao: string
  /** Só dígitos. */
  quantidade: string
  /**
   * Preço unitário já gravado na OS (snapshot), em centavos. null = item novo:
   * vale o preço atual do produto, como o backend fará ao salvar.
   */
  precoGravadoCents: number | null
  /** Quantidade que esta OS já tirou do estoque (edição); conta como disponível para ela. */
  quantidadeReservada: number
}

/** Erro de quantidade por linha, pela `key`. */
export type ItemErrors = Record<string, string>

/** Item como estava gravado na OS em edição, por produto. */
export type OriginalItem = { quantidade: number; precoCents: number }

/** De 3 a 7 letras ou números: aceita placa antiga, Mercosul ou parcial. */
const PLATE_PATTERN = /^[A-Z0-9]{3,7}$/

export function emptyCustomer(): CustomerValues {
  return {
    cliente: '',
    cpf: '',
    telefone: '',
    cep: '',
    endereco: '',
    veiculo: '',
    cor: '',
    placa: '',
  }
}

/**
 * Registro da API -> campos. Telefone, CPF e placa passam pelas mesmas
 * normalizações da digitação: registros antigos podem vir com máscara.
 */
export function customerFromRecord(record: ClienteVeiculo): CustomerValues {
  return {
    cliente: record.cliente ?? '',
    cpf: onlyDigits(record.cpf ?? '').slice(0, 11),
    telefone: onlyDigits(record.telefone ?? '').slice(0, 11),
    cep: '',
    endereco: record.endereco ?? '',
    veiculo: record.veiculo ?? '',
    cor: record.cor ?? '',
    placa: normalizePlate(record.placa ?? ''),
  }
}

/** Mesmas regras do backend (CPF com 11 dígitos, campos obrigatórios), checadas antes de enviar. */
export function validateCustomer(values: CustomerValues): CustomerErrors {
  const errors: CustomerErrors = {}
  if (!values.cliente.trim()) errors.cliente = 'Informe o nome do cliente.'
  if (!values.cpf) errors.cpf = 'Informe o CPF.'
  else if (values.cpf.length !== 11) errors.cpf = 'O CPF deve ter 11 dígitos.'
  if (!values.telefone) errors.telefone = 'Informe o telefone.'
  else if (values.telefone.length < 10) errors.telefone = 'Telefone incompleto.'
  if (!values.veiculo.trim()) errors.veiculo = 'Informe o veículo.'
  if (!values.placa) errors.placa = 'Informe a placa.'
  else if (!PLATE_PATTERN.test(values.placa)) errors.placa = 'Placa incompleta.'
  return errors
}

/** Campos -> parte de cliente/veículo do DTO. Opcionais vazios vão como null. */
export function customerPayload(values: CustomerValues, observacao: string): ClienteVeiculo {
  return {
    cliente: values.cliente.trim(),
    cpf: values.cpf,
    endereco: values.endereco.trim() || null,
    telefone: values.telefone,
    veiculo: values.veiculo.trim(),
    cor: values.cor.trim() || null,
    placa: values.placa,
    observacao: observacao.trim() || null,
  }
}

/* ------------------------------------------------------------------ */
/* Itens                                                               */
/* ------------------------------------------------------------------ */

let rowCounter = 0
const newRowKey = () => `item-${++rowCounter}`

/** Linha nova a partir do produto escolhido no seletor. */
export function rowFromProduto(produto: Produto, original?: OriginalItem): ItemRow {
  return {
    key: newRowKey(),
    produtoId: produto.id,
    codigo: produto.codigo,
    descricao: produto.descricao || produto.codigo,
    quantidade: '1',
    // Produto que já estava gravado na OS mantém o preço da época e a reserva.
    precoGravadoCents: original?.precoCents ?? null,
    quantidadeReservada: original?.quantidade ?? 0,
  }
}

/**
 * Itens gravados -> linhas.
 * - `keepPrice`: mantém o preço gravado (OS em edição). Sem ele, o preço atual
 *   do produto vale (orçamento, que o backend reprecifica ao salvar, e OS
 *   gerada a partir de orçamento).
 * - `reserved`: a quantidade já saiu do estoque por esta OS.
 */
export function rowsFromSnapshots(
  itens: ItemSnapshot[],
  { keepPrice, reserved }: { keepPrice: boolean; reserved: boolean },
): ItemRow[] {
  return itens.map((item) => ({
    key: newRowKey(),
    produtoId: item.produtoId,
    codigo: item.codigo ?? '',
    descricao: item.descricaoProduto || item.codigo || `Produto ${item.produtoId}`,
    quantidade: String(item.quantidade),
    precoGravadoCents: keepPrice ? toCents(item.valorUnitario) : null,
    quantidadeReservada: reserved ? item.quantidade : 0,
  }))
}

/** Itens gravados da OS, por produto: para quem remove e adiciona de volta o mesmo produto. */
export function originalItemsOf(itens: ItemSnapshot[]) {
  return new Map<number, OriginalItem>(
    itens.map((item) => [
      item.produtoId,
      { quantidade: item.quantidade, precoCents: toCents(item.valorUnitario) },
    ]),
  )
}

export function rowQuantity(row: ItemRow) {
  return Number(row.quantidade || 0)
}

/** Preço unitário em centavos. null = produto ainda carregando. */
export function rowUnitCents(row: ItemRow, produto: Produto | undefined) {
  if (row.precoGravadoCents !== null) return row.precoGravadoCents
  return produto ? toCents(produto.valorAVista) : null
}

/** Estoque que esta linha pode usar: o do produto mais o que a própria OS já reservou. */
export function rowAvailableStock(row: ItemRow, produto: Produto | undefined) {
  return produto ? stockOf(produto.quantidadeAtual) + row.quantidadeReservada : null
}

/** Soma dos produtos em centavos. `pending` = algum preço ainda carregando. */
export function productsTotal(rows: ItemRow[], produtos: Map<number, Produto>) {
  let cents = 0
  let pending = false
  for (const row of rows) {
    const unit = rowUnitCents(row, produtos.get(row.produtoId))
    if (unit === null) pending = true
    else cents += unit * rowQuantity(row)
  }
  return { cents, pending }
}

export function validateItems(rows: ItemRow[]): ItemErrors {
  const errors: ItemErrors = {}
  for (const row of rows) {
    if (rowQuantity(row) < 1) errors[row.key] = 'Mínimo 1.'
  }
  return errors
}

export function itemsPayload(rows: ItemRow[]): ItemInput[] {
  return rows.map((row) => ({ produtoId: row.produtoId, quantidade: rowQuantity(row) }))
}
