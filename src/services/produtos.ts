import type { QueryClient } from '@tanstack/react-query'
import { getPage, request, requestBlob } from './http'

/** Foto como o backend devolve. Use `id` para baixar e excluir. */
export type ProdutoFoto = {
  id: number
  nome: string
  tipo: string
  caminho: string
}

export type Produto = {
  id: number
  codigo: string
  descricao: string | null
  fornecedor: string | null
  marca: string | null
  /** Em reais. */
  valorAVista: number
  /** -1 em registros antigos equivale a zero (ver utils/stock). */
  quantidadeAtual: number
  fotos: ProdutoFoto[]
}

/** Campos do ProdutoDTO, sem as fotos. */
export type ProdutoDados = {
  codigo: string
  descricao: string | null
  fornecedor: string | null
  marca: string | null
  valorAVista: number
  /**
   * Obrigatório no cadastro. Na edição, ausente mantém o estoque salvo: só vai
   * quando a pessoa mexeu no campo, para não desfazer baixas feitas por OS
   * enquanto o formulário estava aberto.
   */
  quantidadeAtual?: number
}

export type SaveProdutoInput = {
  dados: ProdutoDados
  /** Arquivos novos. Os nomes precisam ser únicos (ver uniqueFileNames). */
  novasFotos: File[]
  /** Nomes das fotos salvas que continuam no produto. */
  fotosMantidas: string[]
  /** Apaga todas as fotos atuais antes de gravar as novas. */
  apagarFotos?: boolean
}

export type ListProdutosParams = {
  busca?: string
  page: number
  size: number
}

/** Limite do backend por arquivo e por requisição. */
export const FOTOS_MAX_BYTES = 100 * 1024 * 1024

export const produtoKeys = {
  all: ['produtos'] as const,
  list: (params: ListProdutosParams) => ['produtos', 'list', params] as const,
  picker: (busca: string, page: number) => ['produtos', 'picker', busca, page] as const,
  detail: (id: number) => ['produtos', 'detail', id] as const,
  foto: (produtoId: number, fotoId: number) => ['produtos', 'foto', produtoId, fotoId] as const,
}

/**
 * Estoque mudou (OS salva ou excluída): refaz listas e detalhes de produto,
 * mas não as fotos, que continuam iguais.
 */
export function invalidateProdutosStock(queryClient: QueryClient) {
  for (const scope of ['list', 'picker', 'detail']) {
    void queryClient.invalidateQueries({ queryKey: ['produtos', scope] })
  }
}

export function listProdutos(params: ListProdutosParams, signal?: AbortSignal) {
  return getPage<Produto>('/produtos', params, signal)
}

export function getProduto(id: number, signal?: AbortSignal) {
  return request<Produto>(`/produtos/${id}`, { signal })
}

/**
 * Corpo de POST/PUT /produtos. Sem arquivos novos vai JSON; com arquivos vai
 * multipart, com o DTO na parte `dados` (como application/json) e cada arquivo
 * numa parte `fotos`. Todo arquivo enviado precisa estar listado em `fotos` do DTO.
 */
function buildBody(input: SaveProdutoInput) {
  const dto = {
    ...input.dados,
    // Nomes mantidos sem repetição: o backend recusa nome referenciado duas vezes.
    fotos: [...new Set(input.fotosMantidas), ...input.novasFotos.map((file) => file.name)],
    ...(input.apagarFotos ? { apagarFotos: true } : {}),
  }
  if (input.novasFotos.length === 0) return dto

  const form = new FormData()
  form.append('dados', new Blob([JSON.stringify(dto)], { type: 'application/json' }))
  for (const file of input.novasFotos) form.append('fotos', file, file.name)
  return form
}

export function createProduto(input: SaveProdutoInput) {
  return request<Produto>('/produtos', { method: 'POST', body: buildBody(input) })
}

export function updateProduto(id: number, input: SaveProdutoInput) {
  return request<Produto>(`/produtos/${id}`, { method: 'PUT', body: buildBody(input) })
}

/** 409 quando o produto está em alguma OS ou orçamento. */
export function deleteProduto(id: number) {
  return request<void>(`/produtos/${id}`, { method: 'DELETE' })
}

/** Download autenticado: o `<img src>` direto não levaria o token. */
export function downloadFoto(produtoId: number, fotoId: number, signal?: AbortSignal) {
  return requestBlob(`/produtos/${produtoId}/fotos/${fotoId}`, { signal })
}

export function deleteFoto(produtoId: number, fotoId: number) {
  return request<void>(`/produtos/${produtoId}/fotos/${fotoId}`, { method: 'DELETE' })
}

/**
 * Renomeia arquivos para não repetirem nome entre si nem com `taken` (fotos
 * que o produto já tem): o backend recusa nomes duplicados. Câmeras de celular
 * mandam tudo como "image.jpg", então isso acontece bastante.
 * "image.jpg" -> "image (2).jpg".
 */
export function uniqueFileNames(files: File[], taken: Iterable<string>) {
  const used = new Set(taken)
  return files.map((file) => {
    let name = file.name || 'foto'
    if (used.has(name)) {
      const dot = name.lastIndexOf('.')
      const base = dot > 0 ? name.slice(0, dot) : name
      const extension = dot > 0 ? name.slice(dot) : ''
      let counter = 2
      while (used.has(`${base} (${counter})${extension}`)) counter++
      name = `${base} (${counter})${extension}`
    }
    used.add(name)
    return name === file.name
      ? file
      : new File([file], name, { type: file.type, lastModified: file.lastModified })
  })
}
