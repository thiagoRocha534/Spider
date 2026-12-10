import { Navigate, Outlet } from 'react-router'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import { useCurrentUser } from '../hooks/usePermissions'
import { errorMessage } from '../utils/errors'

/**
 * Rota-portão das telas do master. Comum que digitar a URL volta para a raiz.
 * É só conveniência: as rotas da API por trás já respondem 403 para ele.
 */
function RequireMaster() {
  const { data: usuario, isPending, isError, error, refetch } = useCurrentUser()

  if (isPending) {
    return (
      <div
        className="flex flex-1 items-center justify-center py-24"
        role="status"
        aria-label="Carregando"
      >
        <CircularProgress />
      </div>
    )
  }

  if (isError) {
    return (
      <Alert
        severity="error"
        role="alert"
        action={
          <Button color="inherit" size="small" onClick={() => void refetch()}>
            Tentar novamente
          </Button>
        }
      >
        {errorMessage(error, 'Não foi possível verificar seu acesso.')}
      </Alert>
    )
  }

  if (usuario.perfil !== 'MASTER') return <Navigate to="/" replace />

  return <Outlet />
}

export default RequireMaster
