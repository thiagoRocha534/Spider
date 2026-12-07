import type { Atendimento, AtendimentoInput } from '../../services/atendimentos'
import type { Orcamento } from '../../services/orcamentos'
import type { StatusPagamento } from '../../services/types'
import {
  customerFromRecord,
  customerPayload,
  emptyCustomer,
  itemsPayload,
  rowsFromSnapshots,
  validateCustomer,
  validateItems,
} from '../../components/ServiceForm/formValues'
import type {
  CustomerErrors,
  CustomerValues,
  ItemErrors,
  ItemRow,
} from '../../components/ServiceForm/formValues'
import { formatCents, toCents } from '../../utils/money'
import { today } from '../../utils/today'

/** Estado do formulário de OS. Valores em centavos (texto), datas em AAAA-MM-DD. */
export type AtendimentoFormValues = {
  customer: CustomerValues
  dataServico: string
  statusPagamento: StatusPagamento
  itens: ItemRow[]
  descricaoServico: string
  valorServico: string
  desconto: string
  observacao: string
}

export type AtendimentoFormErrors = {
  customer: CustomerErrors
  itens: ItemErrors
  dataServico?: string
  statusPagamento?: string
  valorServico?: string
  desconto?: string
  descricaoServico?: string
  observacao?: string
  /** Erro do formulário como um todo (ex.: nada lançado). */
  general?: string
}

const centsText = (reais: number | null | undefined) => (reais ? String(toCents(reais)) : '')

/**
 * Valores iniciais:
 * - edição: a OS gravada, com o preço gravado de cada item e a quantidade já reservada;
 * - "Gerar OS" a partir de um orçamento: cliente, veículo, serviço e itens do
 *   orçamento, com o preço atual dos produtos (a OS grava o preço do dia);
 * - cadastro: em branco, data de hoje, "A receber".
 */
export function initialAtendimentoValues(
  atendimento?: Atendimento,
  orcamento?: Orcamento,
): AtendimentoFormValues {
  if (atendimento) {
    return {
      customer: customerFromRecord(atendimento),
      dataServico: atendimento.dataServico ?? today(),
      statusPagamento: atendimento.statusPagamento ?? 'A_RECEBER',
      itens: rowsFromSnapshots(atendimento.itens, { keepPrice: true, reserved: true }),
      descricaoServico: atendimento.descricaoServico ?? '',
      valorServico: centsText(atendimento.valorServico),
      desconto: centsText(atendimento.desconto),
      observacao: atendimento.observacao ?? '',
    }
  }

  if (orcamento) {
    return {
      customer: customerFromRecord(orcamento),
      dataServico: today(),
      statusPagamento: 'A_RECEBER',
      itens: rowsFromSnapshots(orcamento.itens, { keepPrice: false, reserved: false }),
      descricaoServico: orcamento.descricaoServico ?? '',
      valorServico: centsText(orcamento.valorServico),
      desconto: '',
      observacao: orcamento.observacao ?? '',
    }
  }

  return {
    customer: emptyCustomer(),
    dataServico: today(),
    statusPagamento: 'A_RECEBER',
    itens: [],
    descricaoServico: '',
    valorServico: '',
    desconto: '',
    observacao: '',
  }
}

/** Totais em centavos. `pending` = algum preço de produto ainda carregando. */
export type AtendimentoTotals = {
  produtos: number
  servico: number
  desconto: number
  total: number
  pending: boolean
}

/** Objeto vazio nos dois mapas = formulário válido. */
export function validateAtendimento(
  values: AtendimentoFormValues,
  totals: AtendimentoTotals,
): AtendimentoFormErrors {
  const errors: AtendimentoFormErrors = {
    customer: validateCustomer(values.customer),
    itens: validateItems(values.itens),
  }

  if (!values.dataServico) errors.dataServico = 'Informe a data do serviço.'

  // Com preço carregando não dá para saber o teto; o backend confere de novo.
  const limit = totals.produtos + totals.servico
  if (!totals.pending && totals.desconto > limit) {
    errors.desconto = `O desconto não pode passar de ${formatCents(limit)} (produtos + serviço).`
  }

  if (values.itens.length === 0 && !values.descricaoServico.trim()) {
    errors.general = 'Adicione ao menos um produto ou descreva o serviço realizado.'
  }

  return errors
}

export function hasErrors(errors: AtendimentoFormErrors) {
  const { customer, itens, ...rest } = errors
  return (
    Object.keys(customer).length > 0 ||
    Object.keys(itens).length > 0 ||
    Object.values(rest).some(Boolean)
  )
}

/** Formulário -> corpo de POST/PUT /atendimentos. */
export function toAtendimentoPayload(values: AtendimentoFormValues): AtendimentoInput {
  return {
    ...customerPayload(values.customer, values.observacao),
    statusPagamento: values.statusPagamento,
    dataServico: values.dataServico,
    desconto: Number(values.desconto || 0) / 100,
    valorServico: Number(values.valorServico || 0) / 100,
    descricaoServico: values.descricaoServico.trim() || null,
    itens: itemsPayload(values.itens),
  }
}
