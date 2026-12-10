import { useAtomValue } from 'jotai'
import { useQuery } from '@tanstack/react-query'
import { authKeys, getMe } from '../services/auth'
import type { Permissao } from '../services/auth'
import { authTokenAtom } from '../store'

/**
 * Usuário logado com perfil e permissões (GET /auth/me).
 *
 * Refaz a consulta ao voltar para a aba e depois de qualquer 403 (ver
 * utils/queryClient): quando o master libera ou revoga algo, a tela acompanha
 * sem novo login. Isto só decide o que mostrar; quem barra de verdade é o backend.
 */
export function useCurrentUser() {
  const token = useAtomValue(authTokenAtom)

  return useQuery({
    queryKey: authKeys.me,
    queryFn: ({ signal }) => getMe(signal),
    enabled: token !== null,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
  })
}

/**
 * `can(permissao)` para esconder ou desabilitar ações. Enquanto o usuário
 * carrega, nada é liberado: melhor um campo bloqueado por um instante do que
 * um botão que dá 403.
 */
export function usePermissions() {
  const { data: usuario } = useCurrentUser()

  return {
    usuario: usuario ?? null,
    isMaster: usuario?.perfil === 'MASTER',
    can: (permissao: Permissao) => usuario?.permissoes.includes(permissao) ?? false,
  }
}
