/**
 * Cliente HTTP da API Spider (fetch puro, sem dependência extra).
 *
 * - Toda requisição leva `Authorization: Bearer <token>`, exceto as marcadas
 *   com `auth: false` (só o login).
 * - Corpo objeto vira JSON; `FormData` vai como multipart, sem Content-Type
 *   manual (o navegador inclui o boundary).
 * - Parâmetros vazios são omitidos da query string, como o backend espera.
 * - Erros sempre viram `ApiError`, com a `mensagem` e os `campos` que o backend
 *   devolve no formato `{timestamp, status, erro, mensagem, caminho, campos?}`.
 */

/**
 * Base da API. Sem VITE_API_URL, "/api" no mesmo domínio: o proxy do Vite (dev)
 * e o nginx do container (produção) repassam para o backend.
 * `||` e não `??`: no build Docker a variável chega como string vazia quando o
 * --build-arg não é informado, e aí o front precisa cair em "/api".
 */
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '')

/** Erro de validação de um campo, como o backend devolve em `campos`. */
export type FieldError = { campo: string; mensagem: string }

type ErrorBody = {
  status?: number
  erro?: string
  mensagem?: string
  campos?: FieldError[]
}

type ErrorCode = 'HTTP' | 'NETWORK' | 'CANCELED'

/** Erro normalizado da camada de dados. A UI trata qualquer falha por aqui. */
export class ApiError extends Error {
  readonly status: number
  readonly code: ErrorCode
  readonly fields: FieldError[]

  constructor(message: string, status: number, code: ErrorCode, fields: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }

  /** Nenhuma resposta chegou: rede, DNS, CORS ou API fora do ar. */
  get isNetworkError() {
    return this.code === 'NETWORK'
  }

  /** Requisição abortada de propósito; não deve virar mensagem na tela. */
  get isCanceled() {
    return this.code === 'CANCELED'
  }

  /** `campos` como mapa campo -> mensagem, para destacar os inputs. */
  get fieldMap(): Record<string, string> {
    return Object.fromEntries(this.fields.map((field) => [field.campo, field.mensagem]))
  }
}

/** Texto padrão por status, usado quando o backend não manda `mensagem`. */
const STATUS_MESSAGES: Record<number, string> = {
  400: 'Dados inválidos. Revise os campos e tente novamente.',
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para esta ação.',
  404: 'Registro não encontrado.',
  409: 'Conflito com os dados atuais. Recarregue e tente novamente.',
  413: 'Arquivo excede o tamanho máximo permitido.',
  415: 'Formato de envio não suportado.',
  429: 'Muitas tentativas. Aguarde alguns instantes e tente novamente.',
  // Sem corpo JSON, 502/503/504 vêm do proxy (Vite ou nginx): o backend está fora do ar.
  502: 'Servidor indisponível no momento. Tente novamente em instantes.',
  503: 'Servidor indisponível no momento. Tente novamente em instantes.',
  504: 'O servidor demorou para responder. Tente novamente em instantes.',
}

/* ------------------------------------------------------------------ */
/* Token e logout forçado                                              */
/* ------------------------------------------------------------------ */

let authToken: string | null = null

/** Chamado pelo store/auth.ts sempre que o token da sessão muda. */
export function setAuthToken(token: string | null) {
  authToken = token
}

type UnauthorizedHandler = (rejectedToken: string) => void
let unauthorizedHandler: UnauthorizedHandler | null = null

/**
 * Registra quem encerra a sessão quando o backend responde 401. Recebe o
 * token recusado: se ele já não é o da sessão, o aviso é ignorado.
 */
export function onUnauthorized(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler
}

/* ------------------------------------------------------------------ */
/* Requisição                                                          */
/* ------------------------------------------------------------------ */

export type QueryParams = Record<string, string | number | boolean | null | undefined>

/** Monta "?a=1&b=2" sem os parâmetros vazios: o backend trata "" diferente de ausente. */
export function toQueryString(params?: QueryParams) {
  if (!params) return ''
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue
    const text = String(value).trim()
    if (text !== '') search.append(key, text)
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: QueryParams
  /** Objeto vira JSON; FormData vai como multipart. */
  body?: unknown
  signal?: AbortSignal
  /** false = rota pública (só o login): não manda token nem derruba a sessão no 401. */
  auth?: boolean
}

async function send(path: string, options: RequestOptions, accept: string) {
  const { method = 'GET', query, body, signal, auth = true } = options
  const token = auth ? authToken : null

  const headers: Record<string, string> = { Accept: accept }
  if (token) headers.Authorization = `Bearer ${token}`

  let payload: BodyInit | undefined
  if (body instanceof FormData) {
    payload = body
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}${toQueryString(query)}`, {
      method,
      headers,
      body: payload,
      signal,
    })
  } catch {
    if (signal?.aborted) throw new ApiError('Requisição cancelada.', 0, 'CANCELED')
    throw new ApiError(
      'Não foi possível conectar à API. Verifique sua conexão e se o servidor está no ar.',
      0,
      'NETWORK',
    )
  }

  if (!response.ok) {
    // Sempre lê o corpo, mesmo em 4xx/5xx: é lá que vem a mensagem do backend.
    const errorBody = (await response.json().catch(() => null)) as ErrorBody | null
    if (response.status === 401 && token) unauthorizedHandler?.(token)

    const message =
      errorBody?.mensagem?.trim() ||
      STATUS_MESSAGES[response.status] ||
      (response.status >= 500
        ? 'Erro inesperado no servidor. Tente novamente em instantes.'
        : 'Não foi possível concluir a operação.')
    throw new ApiError(message, response.status, 'HTTP', errorBody?.campos ?? [])
  }

  return response
}

/** Requisição com resposta JSON. 204 devolve `undefined`. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await send(path, options, 'application/json')
  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}

/** Requisição de arquivo (download autenticado). */
export async function requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
  const response = await send(path, options, '*/*')
  return response.blob()
}

/* ------------------------------------------------------------------ */
/* Paginação                                                           */
/* ------------------------------------------------------------------ */

/** Página no formato do Spring. `number` começa em 0. */
export type Page<T> = {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
}

export type PageParams = { page: number; size: number }

type PageMeta = Partial<Omit<Page<unknown>, 'content'>>
type RawPage<T> = T[] | (PageMeta & { content?: T[]; page?: PageMeta })

/**
 * Normaliza a resposta paginada. Aceita o Page do Spring (metadados na raiz ou
 * em `page`, conforme a versão) e, se vier um array, trata como página única.
 */
export function toPage<T>(raw: RawPage<T>, requested: PageParams): Page<T> {
  if (Array.isArray(raw)) {
    return { content: raw, totalElements: raw.length, totalPages: 1, number: 0, size: raw.length }
  }
  const meta = raw.page ?? raw
  const content = raw.content ?? []
  const size = meta.size ?? requested.size
  const totalElements = meta.totalElements ?? content.length
  return {
    content,
    totalElements,
    totalPages: meta.totalPages ?? Math.max(1, Math.ceil(totalElements / Math.max(size, 1))),
    number: meta.number ?? requested.page,
    size,
  }
}

/** GET paginado: `params` inclui os filtros e `page`/`size`. */
export async function getPage<T>(
  path: string,
  params: QueryParams & PageParams,
  signal?: AbortSignal,
): Promise<Page<T>> {
  const raw = await request<RawPage<T>>(path, { query: params, signal })
  return toPage(raw, params)
}
