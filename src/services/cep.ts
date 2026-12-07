import { request } from './http'

export type Cep = {
  cep: string
  logradouro: string | null
  complemento: string | null
  bairro: string | null
  localidade: string | null
  uf: string | null
}

/** GET /cep/{cep}. Envie só os 8 dígitos. CEP inexistente responde 404. */
export function getCep(digits: string) {
  return request<Cep>(`/cep/${digits}`)
}

/** "logradouro, complemento, bairro, localidade/UF" — o que existir, nessa ordem. */
export function formatCepAddress(cep: Cep) {
  const city = [cep.localidade, cep.uf].filter(Boolean).join('/')
  return [cep.logradouro, cep.complemento, cep.bairro, city]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(', ')
}
