import { useQueries } from '@tanstack/react-query'
import { getProduto, produtoKeys } from '../../services/produtos'
import type { Produto } from '../../services/produtos'

/**
 * Dados atuais (preço e estoque) dos produtos de uma OS/orçamento, por id.
 * Usa o mesmo cache do detalhe de produto: o seletor já grava ali o produto
 * escolhido, então adicionar um item não gera requisição extra.
 */
export function useProductsInfo(ids: number[]) {
  const unique = [...new Set(ids)]
  const results = useQueries({
    queries: unique.map((id) => ({
      queryKey: produtoKeys.detail(id),
      queryFn: ({ signal }: { signal: AbortSignal }) => getProduto(id, signal),
      staleTime: 30_000,
    })),
  })

  const produtos = new Map<number, Produto>()
  unique.forEach((id, index) => {
    const data = results[index]?.data
    if (data) produtos.set(id, data)
  })
  return produtos
}
