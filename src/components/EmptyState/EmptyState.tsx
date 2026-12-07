import type { ReactNode } from 'react'

type EmptyStateProps = {
  icon: ReactNode
  title: string
  description: string
  /** Botão de saída: limpar filtros, cadastrar o primeiro, tentar de novo. */
  action?: ReactNode
  tone?: 'default' | 'error'
}

/** Lista vazia (ou com erro): ícone, título, explicação e o que fazer a seguir. */
function EmptyState({ icon, title, description, action, tone = 'default' }: EmptyStateProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2.5 px-5 py-14 text-center">
      <div
        aria-hidden="true"
        className={`mb-1 flex size-13 items-center justify-center rounded-[14px] ${tone === 'error' ? 'bg-danger-light text-danger' : 'bg-light-red text-spider-red'}`}
      >
        {icon}
      </div>
      <span className="text-[15px] font-semibold">{title}</span>
      <span className="max-w-sm text-sm text-content-muted">{description}</span>
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}

export default EmptyState
