/**
 * Estoque exibível de um produto. Registros antigos usam -1 para "zerado";
 * qualquer valor negativo conta como zero.
 */
export function stockOf(quantidadeAtual: number | null | undefined) {
  return Math.max(0, quantidadeAtual ?? 0)
}

/**
 * Situação de um item diante do estoque disponível:
 * - `falta`: o produto está zerado;
 * - `insuficiente`: a quantidade passa do disponível (o backend permite e zera o estoque);
 * - `esgota`: a quantidade leva o estoque exatamente a zero;
 * - `ok`: sobra estoque.
 */
export type StockSituation = 'falta' | 'insuficiente' | 'esgota' | 'ok'

export function stockSituation(quantidade: number, disponivel: number): StockSituation {
  if (disponivel <= 0) return 'falta'
  if (quantidade > disponivel) return 'insuficiente'
  if (quantidade === disponivel) return 'esgota'
  return 'ok'
}
