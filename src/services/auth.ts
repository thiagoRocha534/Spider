import { request } from './http'

export type LoginCredentials = {
  email: string
  senha: string
}

export type Perfil = 'MASTER' | 'COMUM'

/** Ações que o usuário comum só faz se o master liberar. O master tem todas. */
export type Permissao =
  | 'CADASTRAR_PRODUTO'
  | 'ALTERAR_PRECO_PRODUTO'
  | 'EXCLUIR_PRODUTO'
  | 'ALTERAR_ESTOQUE_PRODUTO'
  | 'APLICAR_DESCONTO'

/**
 * Usuário como a API devolve. `permissoes` são as efetivas: para o master vêm
 * todas, então basta checar a lista. Quem decide de verdade é o backend; o
 * front só usa isto para esconder ou desabilitar o que daria 403.
 */
export type UsuarioDetalhe = {
  id: number
  nome: string | null
  email: string
  perfil: Perfil
  permissoes: Permissao[]
}

/** `tipo` é sempre "Bearer". */
export type LoginResponse = {
  token: string
  tipo: string
  usuario: UsuarioDetalhe
}

export const authKeys = {
  me: ['auth', 'me'] as const,
}

/** POST /auth/login — rota pública: não leva token nem derruba a sessão no 401. */
export function login(credentials: LoginCredentials) {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: credentials,
    auth: false,
  })
}

/** GET /auth/me — perfil e permissões lidos do banco agora, sem precisar de novo login. */
export function getMe(signal?: AbortSignal) {
  return request<UsuarioDetalhe>('/auth/me', { signal })
}
