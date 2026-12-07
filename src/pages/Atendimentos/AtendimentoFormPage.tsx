import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { atendimentoKeys, getAtendimento } from '../../services/atendimentos'
import type { Atendimento } from '../../services/atendimentos'
import { getOrcamento, orcamentoKeys } from '../../services/orcamentos'
import { errorMessage } from '../../utils/errors'
import AtendimentoForm from './AtendimentoForm'

/** Estado de navegação deixado por quem acabou de salvar a OS. */
type NavigationState = { avisos?: string[]; fresh?: boolean } | null

function parseId(value: string | null | undefined) {
  if (!value) return null
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

function Loading({ label }: { label: string }) {
  return (
    <div className="flex flex-1 items-center justify-center py-24" role="status" aria-label={label}>
      <CircularProgress />
    </div>
  )
}

function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Alert
      severity="error"
      role="alert"
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Tentar novamente
        </Button>
      }
    >
      {message}
    </Alert>
  )
}

/**
 * Rotas /atendimentos/novo (cadastro, ou "Gerar OS" com ?orcamento=ID) e
 * /atendimentos/:id (edição). Carrega o que precisa e monta o formulário.
 *
 * O formulário lê os dados só ao montar; por isso espera a versão atual do
 * servidor (não a do cache) e remonta depois de salvar.
 */
function AtendimentoEditor() {
  const params = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const state = location.state as NavigationState

  const isNew = params.id === undefined
  const atendimentoId = parseId(params.id)
  const orcamentoId = isNew ? parseId(searchParams.get('orcamento')) : null

  const [avisos, setAvisos] = useState<string[]>(() => state?.avisos ?? [])
  /** Muda a cada gravação: remonta o formulário com o que o servidor devolveu. */
  const [version, setVersion] = useState(0)

  const atendimentoQuery = useQuery({
    queryKey: atendimentoKeys.detail(atendimentoId ?? 0),
    queryFn: ({ signal }) => getAtendimento(atendimentoId!, signal),
    enabled: atendimentoId !== null,
    staleTime: 0,
  })

  const orcamentoQuery = useQuery({
    queryKey: orcamentoKeys.detail(orcamentoId ?? 0),
    queryFn: ({ signal }) => getOrcamento(orcamentoId!, signal),
    enabled: orcamentoId !== null,
    staleTime: 0,
  })

  function handleSaved(saved: Atendimento, created: boolean) {
    if (created) {
      navigate(`/atendimentos/${saved.id}`, {
        replace: true,
        state: { avisos: saved.avisos ?? [], fresh: true } satisfies NavigationState,
      })
      return
    }
    setAvisos(saved.avisos ?? [])
    setVersion((current) => current + 1)
  }

  if (!isNew && atendimentoId === null) return <Navigate to="/atendimentos" replace />

  if (atendimentoId !== null) {
    const query = atendimentoQuery
    // Acabou de salvar: o cache já tem a resposta do servidor. Senão, espera o GET.
    const ready = query.data && (query.isFetchedAfterMount || state?.fresh)
    if (query.isError && !ready) {
      return (
        <LoadError
          message={errorMessage(query.error, 'Não foi possível carregar a OS.')}
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (!ready) return <Loading label="Carregando OS" />
    return (
      <AtendimentoForm
        key={`${atendimentoId}-${version}`}
        atendimento={query.data}
        avisos={avisos}
        onSaved={handleSaved}
      />
    )
  }

  if (orcamentoId !== null) {
    const query = orcamentoQuery
    if (query.isError) {
      return (
        <LoadError
          message={errorMessage(query.error, 'Não foi possível carregar o orçamento.')}
          onRetry={() => void query.refetch()}
        />
      )
    }
    if (!query.data || !query.isFetchedAfterMount) return <Loading label="Carregando orçamento" />
    return <AtendimentoForm orcamento={query.data} avisos={avisos} onSaved={handleSaved} />
  }

  return <AtendimentoForm avisos={avisos} onSaved={handleSaved} />
}

/**
 * `key` pela navegação: ir de /novo para /12 (depois de criar) ou abrir outra
 * OS sempre começa com o estado limpo.
 */
function AtendimentoFormPage() {
  const location = useLocation()
  return <AtendimentoEditor key={location.key} />
}

export default AtendimentoFormPage
