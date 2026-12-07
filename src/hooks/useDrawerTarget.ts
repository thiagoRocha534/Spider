import { useState } from 'react'

type DrawerState<T> = {
  open: boolean
  /** null = cadastro; registro = edição. */
  target: T | null
  /** Muda a cada abertura: remonta o formulário limpo, mesmo reabrindo o mesmo registro. */
  session: number
}

/**
 * Estado de um painel de cadastro/edição. Fechar mantém o registro, para o
 * título não piscar durante a animação de saída.
 */
export function useDrawerTarget<T>() {
  const [state, setState] = useState<DrawerState<T>>({ open: false, target: null, session: 0 })

  return {
    ...state,
    openNew: () =>
      setState((current) => ({ open: true, target: null, session: current.session + 1 })),
    openEdit: (target: T) =>
      setState((current) => ({ open: true, target, session: current.session + 1 })),
    close: () => setState((current) => ({ ...current, open: false })),
  }
}
