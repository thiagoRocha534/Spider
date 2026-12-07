import type { ReactNode } from 'react'

type PageHeaderProps = {
  title: string
  description?: string
  /** Ação principal da tela (ex.: "Novo atendimento"). */
  actions?: ReactNode
}

/** Cabeçalho das telas de listagem: título, descrição e a ação principal. */
function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
        {description && <p className="text-sm text-content-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-col gap-2 sm:flex-row">{actions}</div>}
    </header>
  )
}

export default PageHeader
