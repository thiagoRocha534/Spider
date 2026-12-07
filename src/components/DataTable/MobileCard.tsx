import type { ReactNode } from 'react'

type MobileCardProps = {
  onClick?: () => void
  children: ReactNode
  /** Ações (ícones) no canto superior direito, fora da área clicável do card. */
  actions?: ReactNode
}

/**
 * Card de uma linha na listagem mobile. O card inteiro abre o registro; as
 * ações ficam por cima, fora do botão, para não abrirem o registro junto.
 */
function MobileCard({ onClick, children, actions }: MobileCardProps) {
  const content = <div className="flex flex-col gap-1.5">{children}</div>
  const padding = `px-4 py-4 ${actions ? 'pr-24' : ''}`

  return (
    <>
      {onClick ? (
        <button
          type="button"
          onClick={onClick}
          className={`w-full text-left transition-colors hover:bg-[#f7f9fd] ${padding}`}
        >
          {content}
        </button>
      ) : (
        <div className={padding}>{content}</div>
      )}
      {actions && <div className="absolute top-3 right-2 flex gap-0.5">{actions}</div>}
    </>
  )
}

export default MobileCard
