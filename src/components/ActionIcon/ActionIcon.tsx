import type { MouseEvent, ReactNode } from 'react'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import CircularProgress from '@mui/material/CircularProgress'

type ActionIconProps = {
  label: string
  icon: ReactNode
  onClick: () => void
  /** danger = vermelho no hover (excluir). */
  tone?: 'default' | 'danger'
  loading?: boolean
  disabled?: boolean
}

/**
 * Ação de uma linha de listagem (editar, imprimir, excluir). O clique não sobe
 * para a linha, que tem a sua própria ação (abrir o registro).
 */
function ActionIcon({
  label,
  icon,
  onClick,
  tone = 'default',
  loading = false,
  disabled = false,
}: ActionIconProps) {
  function handleClick(event: MouseEvent) {
    event.stopPropagation()
    onClick()
  }

  const hover =
    tone === 'danger'
      ? { color: 'error.main', bgcolor: 'error.light' }
      : { color: 'primary.main', bgcolor: 'primary.light' }

  return (
    <Tooltip title={label}>
      {/* span: Tooltip precisa de um filho que receba eventos mesmo com o botão desabilitado. */}
      <span>
        <IconButton
          size="small"
          onClick={handleClick}
          disabled={disabled || loading}
          aria-label={label}
          sx={{ color: 'text.secondary', '&:hover': hover }}
        >
          {loading ? <CircularProgress size={16} color="inherit" /> : icon}
        </IconButton>
      </span>
    </Tooltip>
  )
}

export default ActionIcon
