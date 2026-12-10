import { useState } from 'react'
import type { FormEvent } from 'react'
import { useSetAtom } from 'jotai'
import { useNavigate, useLocation } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import { authKeys, login } from '../../services/auth'
import { ApiError } from '../../services/http'
import { signInAtom } from '../../store'
import Brand from '../../components/Brand/Brand'

/** Para onde mandar o usuário depois do login quando não veio de outra página. */
const DEFAULT_REDIRECT = '/'

const SERVER_ERROR_MESSAGE = 'Não foi possível entrar agora. Tente novamente em instantes.'

/**
 * Mensagem da falha de login. O 429 vem do limite de 10 falhas por minuto do
 * backend; os demais status ganham um texto próprio da tela.
 */
function loginErrorMessage(error: Error) {
  if (!(error instanceof ApiError)) return SERVER_ERROR_MESSAGE
  if (error.isNetworkError) return error.message

  switch (error.status) {
    case 400:
      return 'Preencha um e-mail válido e a senha.'
    case 401:
      return 'E-mail ou senha incorretos.'
    case 429:
      return 'Muitas tentativas de login. Aguarde cerca de 1 minuto e tente novamente.'
  }
  return error.status >= 500 ? SERVER_ERROR_MESSAGE : error.message
}

/**
 * Tela de login (POST /auth/login). Card centralizado com e-mail, senha e o
 * botão de entrar. O token vai para o `signInAtom`, que guarda a sessão.
 */
function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const signIn = useSetAtom(signInAtom)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const location = useLocation()

  /** Rota que o RequireAuth guardou ao barrar o acesso, se houver. */
  const from = (location.state as { from?: string } | null)?.from ?? DEFAULT_REDIRECT

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (data) => {
      signIn(data.token)
      // O login já traz perfil e permissões: a primeira tela abre sem esperar o /auth/me.
      queryClient.setQueryData(authKeys.me, data.usuario)
      // `replace` tira o /login do histórico: o botão voltar não retorna para cá.
      navigate(from, { replace: true })
    },
  })

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    mutation.mutate({ email: email.trim(), senha: password })
  }

  const errorMessage = mutation.error ? loginErrorMessage(mutation.error) : null

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-canvas px-4 py-12">
      <Brand className="size-20" />
      <main className="w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(20,23,26,0.04)] sm:p-8">
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight">Entrar</h1>
          <p className="mt-1 text-sm text-content-muted">Acesse com seu e-mail e senha.</p>
        </div>

        {/* noValidate: quem valida e escreve as mensagens é o app, não o navegador. */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <TextField
            label="E-mail"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            autoFocus
            required
            fullWidth
            disabled={mutation.isPending}
          />

          <TextField
            label="Senha"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
            fullWidth
            disabled={mutation.isPending}
          />

          {errorMessage && (
            // role="alert" faz o leitor de tela anunciar a falha sem mover o foco.
            <Alert severity="error" role="alert">
              {errorMessage}
            </Alert>
          )}

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            loading={mutation.isPending}
            loadingPosition="start"
            disabled={!email.trim() || !password}
            sx={{ mt: 1 }}
          >
            {mutation.isPending ? 'Entrando...' : 'Entrar'}
          </Button>
        </form>
      </main>
    </div>
  )
}

export default Login
