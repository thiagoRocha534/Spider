import type { ReactNode } from 'react'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Button from '@mui/material/Button'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'

type ConfirmDialogProps = {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  /** Texto do botão enquanto a ação roda (ex.: "Excluindo..."). */
  pendingLabel?: string
  pending?: boolean
  /** danger = exclusão (vermelho); primary = ação comum (ex.: marcar como pago). */
  tone?: 'danger' | 'primary'
  icon?: ReactNode
  onConfirm: () => void
  onClose: () => void
  /** Depois da animação de saída: bom lugar para limpar o estado da ação. */
  onExited?: () => void
}

/**
 * Confirmação de ação: ícone, título, descrição e os botões. Durante a ação
 * não fecha (o resultado apareceria com a modal já sumindo).
 */
function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pendingLabel,
  pending = false,
  tone = 'danger',
  icon,
  onConfirm,
  onClose,
  onExited,
}: ConfirmDialogProps) {
  const danger = tone === 'danger'

  function handleClose() {
    if (!pending) onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      slotProps={{ transition: { onExited } }}
      maxWidth="xs"
      fullWidth
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <DialogContent className="flex flex-col items-center pt-8! text-center">
        <div
          className={`mb-4 flex size-16 items-center justify-center rounded-full ${danger ? 'bg-danger-light text-danger' : 'bg-light-red text-spider-red'}`}
        >
          {icon ?? <WarningAmberRoundedIcon sx={{ fontSize: 36 }} />}
        </div>

        <DialogTitle
          id="confirm-dialog-title"
          className="p-0! text-content"
          sx={{ fontWeight: 600 }}
        >
          {title}
        </DialogTitle>

        <DialogContentText id="confirm-dialog-description" component="div" sx={{ mt: 1 }}>
          {description}
        </DialogContentText>
      </DialogContent>

      <DialogActions className="flex-col-reverse gap-3 px-6! pb-6! sm:flex-row">
        <Button
          variant="outlined"
          onClick={handleClose}
          disabled={pending}
          fullWidth
          sx={{ m: '0 !important' }}
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          color={danger ? 'error' : 'primary'}
          onClick={onConfirm}
          loading={pending}
          loadingPosition="start"
          fullWidth
          sx={{ m: '0 !important' }}
        >
          {pending ? (pendingLabel ?? confirmLabel) : confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ConfirmDialog
