import type { ReactNode } from 'react'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'

/** Largura do painel no desktop. No mobile ele ocupa a tela inteira. */
const DRAWER_WIDTH = 560

type SideDrawerProps = {
  open: boolean
  onClose: () => void
  /** Depois da animação de saída: bom lugar para desmontar o formulário. */
  onExited?: () => void
  titleId: string
  title: string
  subtitle: string
  children: ReactNode
}

/**
 * Painel lateral de cadastro/edição (produto, conta a pagar). Abre pela
 * direita sobre a listagem, que continua à vista ao fundo.
 */
function SideDrawer({
  open,
  onClose,
  onExited,
  titleId,
  title,
  subtitle,
  children,
}: SideDrawerProps) {
  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      slotProps={{
        transition: { onExited },
        paper: {
          role: 'dialog',
          'aria-modal': true,
          'aria-labelledby': titleId,
          sx: {
            width: { xs: '100%', sm: DRAWER_WIDTH },
            boxShadow: '-12px 0 40px rgba(28, 28, 30, 0.18)',
          },
        },
      }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 pt-5 pb-4 sm:px-6 sm:pt-6 sm:pb-5">
          <div className="flex flex-col gap-1">
            <h2 id={titleId} className="text-xl font-semibold tracking-tight">
              {title}
            </h2>
            <p className="text-sm text-content-muted">{subtitle}</p>
          </div>
          <IconButton
            onClick={onClose}
            aria-label="Fechar"
            sx={{ color: 'text.secondary', mr: -1 }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </div>
        {children}
      </div>
    </Drawer>
  )
}

export default SideDrawer
