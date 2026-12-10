import type { Permissao, UsuarioDetalhe } from './auth'
import { request } from './http'

/** Item do catálogo de permissões, com o texto que a tela do master mostra. */
export type PermissaoInfo = {
  codigo: Permissao
  descricao: string
}

/** Corpo do POST /usuarios. O usuário criado é sempre comum. */
export type UsuarioInput = {
  nome: string
  email: string
  senha: string
  permissoes: Permissao[]
}

export const usuarioKeys = {
  all: ['usuarios'] as const,
  list: ['usuarios', 'list'] as const,
  permissoes: ['usuarios', 'permissoes'] as const,
}

/** GET /usuarios (só master): todos, sem paginação, ordenados por nome. */
export function listUsuarios(signal?: AbortSignal) {
  return request<UsuarioDetalhe[]>('/usuarios', { signal })
}

/** GET /permissoes (só master): catálogo, na ordem em que a tela mostra. */
export function listPermissoes(signal?: AbortSignal) {
  return request<PermissaoInfo[]>('/permissoes', { signal })
}

/** POST /usuarios (só master). 409 se o e-mail já existe. */
export function createUsuario(body: UsuarioInput) {
  return request<UsuarioDetalhe>('/usuarios', { method: 'POST', body })
}

/** PUT /usuarios/{id}/permissoes (só master): substitui o conjunto inteiro. */
export function updatePermissoes(id: number, permissoes: Permissao[]) {
  return request<UsuarioDetalhe>(`/usuarios/${id}/permissoes`, {
    method: 'PUT',
    body: { permissoes },
  })
}
