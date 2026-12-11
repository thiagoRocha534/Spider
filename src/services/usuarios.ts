import type { Permissao, UsuarioDetalhe } from './auth'
import { request } from './http'

/** Item do catálogo de permissões, com o texto que a tela do master mostra. */
export type PermissaoInfo = {
  codigo: Permissao
  descricao: string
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

/** PUT /usuarios/{id}/permissoes (só master): substitui o conjunto inteiro. */
export function updatePermissoes(id: number, permissoes: Permissao[]) {
  return request<UsuarioDetalhe>(`/usuarios/${id}/permissoes`, {
    method: 'PUT',
    body: { permissoes },
  })
}
