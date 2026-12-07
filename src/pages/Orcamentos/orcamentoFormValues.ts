import type { Orcamento, OrcamentoInput } from '../../services/orcamentos'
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
import { toCents } from '../../utils/money'
import { today } from '../../utils/today'

export type OrcamentoFormValues = {
  customer: CustomerValues
  dataOrcamento: string
  itens: ItemRow[]
  descricaoServico: string
  /** Centavos, em texto. */
  valorServico: string
  observacao: string
}

export type OrcamentoFormErrors = {
  customer: CustomerErrors
  itens: ItemErrors
  dataOrcamento?: string
  descricaoServico?: string
  valorServico?: string
  observacao?: string
  general?: string
}

/**
 * Valores iniciais. Os itens usam sempre o preço atual do produto: ao salvar,
 * o backend refaz o orçamento com os preços do dia.
 */
export function initialOrcamentoValues(orcamento?: Orcamento): OrcamentoFormValues {
  if (!orcamento) {
    return {
      customer: emptyCustomer(),
      dataOrcamento: today(),
      itens: [],
      descricaoServico: '',
      valorServico: '',
      observacao: '',
    }
  }
  return {
    customer: customerFromRecord(orcamento),
    dataOrcamento: orcamento.dataOrcamento ?? today(),
    itens: rowsFromSnapshots(orcamento.itens, { keepPrice: false, reserved: false }),
    descricaoServico: orcamento.descricaoServico ?? '',
    valorServico: orcamento.valorServico ? String(toCents(orcamento.valorServico)) : '',
    observacao: orcamento.observacao ?? '',
  }
}

export function validateOrcamento(values: OrcamentoFormValues): OrcamentoFormErrors {
  const errors: OrcamentoFormErrors = {
    customer: validateCustomer(values.customer),
    itens: validateItems(values.itens),
  }
  if (!values.dataOrcamento) errors.dataOrcamento = 'Informe a data do orçamento.'
  if (values.itens.length === 0 && !values.descricaoServico.trim()) {
    errors.general = 'Adicione ao menos um produto ou descreva o serviço a ser feito.'
  }
  return errors
}

export function hasOrcamentoErrors(errors: OrcamentoFormErrors) {
  const { customer, itens, ...rest } = errors
  return (
    Object.keys(customer).length > 0 ||
    Object.keys(itens).length > 0 ||
    Object.values(rest).some(Boolean)
  )
}

/** Formulário -> corpo de POST/PUT /orcamentos. */
export function toOrcamentoPayload(values: OrcamentoFormValues): OrcamentoInput {
  return {
    ...customerPayload(values.customer, values.observacao),
    dataOrcamento: values.dataOrcamento,
    descricaoServico: values.descricaoServico.trim() || null,
    valorServico: Number(values.valorServico || 0) / 100,
    itens: itemsPayload(values.itens),
  }
}
