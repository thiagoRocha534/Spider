import { useAtomValue } from 'jotai'
import { Navigate, Route, Routes } from 'react-router'
import App from '../App'
import AtendimentoFormPage from '../pages/Atendimentos/AtendimentoFormPage'
import AtendimentosPage from '../pages/Atendimentos/AtendimentosPage'
import ContasPagarPage from '../pages/ContasPagar/ContasPagarPage'
import ContasReceberPage from '../pages/ContasReceber/ContasReceberPage'
import Login from '../pages/Login/Login'
import OrcamentoFormPage from '../pages/Orcamentos/OrcamentoFormPage'
import OrcamentoPreviewPage from '../pages/Orcamentos/OrcamentoPreviewPage'
import OrcamentosPage from '../pages/Orcamentos/OrcamentosPage'
import ProdutosPage from '../pages/Produtos/ProdutosPage'
import UsuariosPage from '../pages/Usuarios/UsuariosPage'
import RequireAuth from './RequireAuth'
import RequireMaster from './RequireMaster'
import { isAuthenticatedAtom } from '../store'

/**
 * Mapa de rotas da aplicação.
 *
 * `/login` é a única rota pública. Todo o resto fica abaixo do RequireAuth,
 * com o App como casca (Layout). Uma página por área: Atendimentos (OS),
 * Contas a receber, Contas a pagar, Orçamentos e Produtos; Usuários só para o master.
 */
function AppRoutes() {
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)

  return (
    <Routes>
      {/* Quem já está logado não tem por que ver a tela de login de novo. */}
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />

      <Route element={<RequireAuth />}>
        <Route element={<App />}>
          <Route index element={<Navigate to="/atendimentos" replace />} />

          <Route path="atendimentos" element={<AtendimentosPage />} />
          {/* ?orcamento=ID preenche a OS a partir de um orçamento. */}
          <Route path="atendimentos/novo" element={<AtendimentoFormPage />} />
          <Route path="atendimentos/:id" element={<AtendimentoFormPage />} />

          <Route path="contas-a-receber" element={<ContasReceberPage />} />
          <Route path="contas-a-pagar" element={<ContasPagarPage />} />

          <Route path="orcamentos" element={<OrcamentosPage />} />
          <Route path="orcamentos/novo" element={<OrcamentoFormPage />} />
          <Route path="orcamentos/:id" element={<OrcamentoPreviewPage />} />
          <Route path="orcamentos/:id/editar" element={<OrcamentoFormPage />} />

          <Route path="produtos" element={<ProdutosPage />} />

          {/* Só o master: o comum que digitar a URL volta para a raiz. */}
          <Route element={<RequireMaster />}>
            <Route path="usuarios" element={<UsuariosPage />} />
          </Route>
        </Route>
      </Route>

      {/* Qualquer URL desconhecida volta para a raiz, que decide entre o app e o login. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default AppRoutes
