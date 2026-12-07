import { Navigate, useLocation, useParams } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { getOrcamento, orcamentoKeys } from '../../services/orcamentos'
import { errorMessage } from '../../utils/errors'
import OrcamentoForm from './OrcamentoForm'

/**
 * Rotas /orcamentos/novo e /orcamentos/:id/editar. Na edição, espera a versão
 * atual do servidor antes de montar o formulário (ele lê os dados só ao montar).
 */
function OrcamentoEditor() {
  const params = useParams()
  const id = params.id === undefined ? null : Number(params.id)
  const invalid = id !== null && !(Number.isInteger(id) && id > 0)

  const query = useQuery({
    queryKey: orcamentoKeys.detail(id ?? 0),
    queryFn: ({ signal }) => getOrcamento(id!, signal),
    enabled: id !== null && !invalid,
    staleTime: 0,
  })

  if (invalid) return <Navigate to="/orcamentos" replace />
  if (id === null) return <OrcamentoForm />

  if (query.isError) {
    return (
      <Alert
        severity="error"
        role="alert"
        action={
          <Button color="inherit" size="small" onClick={() => void query.refetch()}>
            Tentar novamente
          </Button>
        }
      >
        {errorMessage(query.error, 'Não foi possível carregar o orçamento.')}
      </Alert>
    )
  }

  if (!query.data || !query.isFetchedAfterMount) {
    return (
      <div
        className="flex items-center justify-center py-24"
        role="status"
        aria-label="Carregando orçamento"
      >
        <CircularProgress />
      </div>
    )
  }

  return <OrcamentoForm orcamento={query.data} />
}

function OrcamentoFormPage() {
  const location = useLocation()
  return <OrcamentoEditor key={location.key} />
}

export default OrcamentoFormPage
