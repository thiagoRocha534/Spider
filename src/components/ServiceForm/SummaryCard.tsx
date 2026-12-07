import type { ReactNode } from 'react'

export type SummaryLine = {
  label: string
  value: string
}

type SummaryCardProps = {
  title: string
  /** Etiqueta ao lado do título (ex.: status de pagamento). */
  badge?: ReactNode
  lines: SummaryLine[]
  total: string
  /** Texto pequeno embaixo do total. */
  note?: ReactNode
  /** Conteúdo extra (avisos de estoque, por exemplo). */
  children?: ReactNode
}

/** Resumo de valores da OS/orçamento, atualizado enquanto o formulário é preenchido. */
function SummaryCard({ title, badge, lines, total, note, children }: SummaryCardProps) {
  return (
    <section
      aria-label={title}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-base font-semibold tracking-tight">{title}</span>
        {badge}
      </div>

      <dl className="flex flex-col gap-2 text-sm">
        {lines.map((line) => (
          <div key={line.label} className="flex items-baseline justify-between gap-3">
            <dt className="text-content-muted">{line.label}</dt>
            <dd className="tabular-nums">{line.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex items-center justify-between gap-3 rounded-xl bg-deep-black px-4 py-3 text-white">
        <span className="text-xs font-semibold tracking-[0.12em] uppercase">Total</span>
        <span className="text-xl font-semibold tabular-nums" aria-live="polite">
          {total}
        </span>
      </div>

      {note && <p className="text-xs text-content-muted">{note}</p>}
      {children}
    </section>
  )
}

export default SummaryCard
