/**
 * Tipos compartilhados pelos serviços. Nomes iguais aos do backend, para os
 * objetos irem e voltarem da API sem conversão.
 */

export type StatusPagamento = 'PAGO' | 'A_RECEBER'
export type FormaPagamento = 'CREDITO' | 'BOLETO' | 'PIX' | 'DINHEIRO'
/** Calculado pelo backend: PAGO quando quitada, VENCIDO após o vencimento, senão PENDENTE. */
export type StatusContaPagar = 'PAGO' | 'VENCIDO' | 'PENDENTE'

/** Item enviado em OS e orçamento. O produto não pode se repetir na lista. */
export type ItemInput = {
  produtoId: number
  quantidade: number
}

/**
 * Item como o backend devolve: código, descrição e `valorUnitario` são uma
 * cópia (snapshot) do produto no momento do lançamento.
 */
export type ItemSnapshot = {
  id: number
  produtoId: number
  codigo: string | null
  descricaoProduto: string | null
  quantidade: number
  valorUnitario: number
  subtotal: number
}

/** Dados do cliente e do veículo, iguais em atendimento e orçamento. */
export type ClienteVeiculo = {
  cliente: string
  cpf: string
  endereco: string | null
  telefone: string
  veiculo: string
  cor: string | null
  placa: string
  observacao: string | null
}

/** Datas da API sempre em AAAA-MM-DD. */
export type IsoDate = string
