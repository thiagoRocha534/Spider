import type { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'

type FormPageProps = {
  /** Listagem de onde o formulário veio. */
  backTo: string
  backLabel: string
  title: string
  subtitle?: ReactNode
  /** Ações do registro salvo (imprimir, excluir...). */
  headerActions?: ReactNode
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  /** Coluna lateral (resumo e totais). No celular vai para o fim. */
  aside: ReactNode
  /** Botões de salvar/cancelar, numa barra fixa no rodapé. */
  footer: ReactNode
  children: ReactNode
}

/**
 * Página de formulário (OS e orçamento): voltar, título e ações no topo,
 * seções à esquerda, resumo fixo à direita no desktop e os botões numa barra
 * presa ao rodapé, sempre à mão no meio de um formulário longo.
 */
function FormPage({
  backTo,
  backLabel,
  title,
  subtitle,
  headerActions,
  onSubmit,
  aside,
  footer,
  children,
}: FormPageProps) {
  return (
    // noValidate: quem valida e escreve as mensagens é o app, não o navegador.
    <form onSubmit={onSubmit} noValidate className="-mb-6 flex flex-col gap-6 md:-mb-8">
      <header className="flex flex-col gap-3">
        <Link
          to={backTo}
          className="inline-flex w-fit items-center gap-1 text-sm font-medium text-content-muted transition-colors hover:text-content"
        >
          <ArrowBackRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
          {backLabel}
        </Link>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">{title}</h1>
            {subtitle && <p className="text-sm text-content-muted">{subtitle}</p>}
          </div>
          {headerActions && <div className="flex shrink-0 flex-wrap gap-2">{headerActions}</div>}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">{children}</div>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6">{aside}</aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-col-reverse gap-3 border-t border-line bg-surface/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:flex-row sm:justify-end sm:px-6 lg:-mx-10 lg:px-10">
        {footer}
      </div>
    </form>
  )
}

export default FormPage
