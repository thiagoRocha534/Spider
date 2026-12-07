import type { ReactNode } from 'react'
import {
  FORMA_PAGAMENTO_LABEL,
  STATUS_CONTA_PAGAR_LABEL,
  STATUS_PAGAMENTO_LABEL,
} from '../../constants/labels'
import type { FormaPagamento, StatusContaPagar, StatusPagamento } from '../../services/types'
import { stockOf } from '../../utils/stock'

type Tone = 'green' | 'amber' | 'red' | 'blue' | 'slate' | 'cyan' | 'purple'

const TONES: Record<Tone, string> = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  slate: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  cyan: 'bg-cyan-50 text-cyan-800 ring-cyan-600/25',
  purple: 'bg-purple-50 text-purple-700 ring-purple-600/20',
}

type BadgeProps = {
  tone: Tone
  children: ReactNode
  /** Bolinha à esquerda: reforça o status para quem não distingue bem as cores. */
  dot?: boolean
}

/** Etiqueta colorida de status. A cor nunca é a única pista: o texto sempre diz o status. */
export function Badge({ tone, children, dot = true }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset ${TONES[tone]}`}
    >
      {dot && <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

const PAGAMENTO_TONE: Record<StatusPagamento, Tone> = { PAGO: 'green', A_RECEBER: 'amber' }

/** Status de pagamento da OS: Pago (verde) ou A receber (âmbar). */
export function PaymentStatusBadge({ status }: { status: StatusPagamento }) {
  return <Badge tone={PAGAMENTO_TONE[status]}>{STATUS_PAGAMENTO_LABEL[status]}</Badge>
}

const CONTA_TONE: Record<StatusContaPagar, Tone> = {
  PAGO: 'green',
  PENDENTE: 'blue',
  VENCIDO: 'red',
}

/** Status calculado da conta a pagar: Pago, Pendente ou Vencido. */
export function ContaStatusBadge({ status }: { status: StatusContaPagar }) {
  return <Badge tone={CONTA_TONE[status]}>{STATUS_CONTA_PAGAR_LABEL[status]}</Badge>
}

const FORMA_TONE: Record<FormaPagamento, Tone> = {
  PIX: 'cyan',
  DINHEIRO: 'green',
  CREDITO: 'blue',
  BOLETO: 'purple',
}

export function FormaPagamentoBadge({ forma }: { forma: FormaPagamento }) {
  return (
    <Badge tone={FORMA_TONE[forma]} dot={false}>
      {FORMA_PAGAMENTO_LABEL[forma]}
    </Badge>
  )
}

/** Estoque do produto: "Em falta" quando zerado (-1 conta como zero). */
export function StockBadge({ quantidade }: { quantidade: number }) {
  const stock = stockOf(quantidade)
  if (stock === 0) return <Badge tone="red">Em falta</Badge>
  return (
    <Badge tone={stock <= 2 ? 'amber' : 'slate'} dot={false}>
      {stock} em estoque
    </Badge>
  )
}
