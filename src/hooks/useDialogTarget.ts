import { useState } from 'react'

/**
 * Estado de uma modal que age sobre um registro (excluir, marcar como pago).
 * Fechar mantém o registro, para o texto não sumir durante a animação de saída.
 */
export function useDialogTarget<T>() {
  const [state, setState] = useState<{ open: boolean; target: T | null }>({
    open: false,
    target: null,
  })

  return {
    open: state.open,
    target: state.target,
    show: (target: T) => setState({ open: true, target }),
    hide: () => setState((current) => ({ ...current, open: false })),
  }
}
