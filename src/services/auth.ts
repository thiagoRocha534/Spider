import { request } from './http'

export type LoginCredentials = {
  email: string
  senha: string
}

/** `tipo` é sempre "Bearer". */
export type LoginResponse = {
  token: string
  tipo: string
}

/** POST /auth/login — rota pública: não leva token nem derruba a sessão no 401. */
export function login(credentials: LoginCredentials) {
  return request<LoginResponse>('/auth/login', {
    method: 'POST',
    body: credentials,
    auth: false,
  })
}
