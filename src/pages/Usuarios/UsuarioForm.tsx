import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import TextField from '@mui/material/TextField'
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined'
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined'
import FormSection from '../../components/FormSection/FormSection'
import { useServerErrors } from '../../hooks/useServerErrors'
import type { Permissao } from '../../services/auth'
import { createUsuario, usuarioKeys } from '../../services/usuarios'
import type { PermissaoInfo } from '../../services/usuarios'
import { notifyError } from '../../utils/errors'

type Values = {
  nome: string
  email: string
  senha: string
  permissoes: Permissao[]
}

type Errors = Partial<Record<'nome' | 'email' | 'senha', string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.nome.trim()) errors.nome = 'Informe o nome.'
  if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Informe um e-mail válido.'
  if (!values.senha) errors.senha = 'Informe uma senha.'
  return errors
}

type UsuarioFormProps = {
  /** Catálogo de permissões, na ordem da tela. */
  catalogo: PermissaoInfo[]
  onClose: () => void
}

/** Cadastro de usuário comum (POST /usuarios), já com as permissões iniciais. */
function UsuarioForm({ catalogo, onClose }: UsuarioFormProps) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<Values>({ nome: '', email: '', senha: '', permissoes: [] })
  const [submitted, setSubmitted] = useState(false)
  const server = useServerErrors()

  const clientErrors = validate(values)
  const errors: Errors = { ...(submitted ? clientErrors : {}), ...server.fields }

  const save = useMutation({
    mutationFn: () =>
      createUsuario({
        nome: values.nome.trim(),
        email: values.email.trim(),
        senha: values.senha,
        // Na ordem do catálogo, como a API devolve.
        permissoes: catalogo
          .map((permissao) => permissao.codigo)
          .filter((codigo) => values.permissoes.includes(codigo)),
      }),
    onSuccess: (criado) => {
      void queryClient.invalidateQueries({ queryKey: usuarioKeys.list })
      toast.success(`Usuário ${criado.nome ?? criado.email} cadastrado.`)
      onClose()
    },
    onError: (error) => {
      server.capture(error)
      notifyError(error, 'Erro inesperado ao cadastrar o usuário, tente novamente.')
    },
  })

  function setField<K extends keyof Values>(field: K, value: Values[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    server.clearField(field)
  }

  function togglePermissao(codigo: Permissao, liberar: boolean) {
    setField(
      'permissoes',
      liberar
        ? [...values.permissoes, codigo]
        : values.permissoes.filter((atual) => atual !== codigo),
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(clientErrors).length > 0) return
    save.mutate()
  }

  const disabled = save.isPending

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
        <div className="flex flex-col gap-5">
          <FormSection
            title="Acesso"
            description="Nome, e-mail e senha para entrar no sistema."
            icon={<PersonAddAlt1OutlinedIcon fontSize="small" />}
          >
            <TextField
              label="Nome"
              value={values.nome}
              onChange={(event) => setField('nome', event.target.value)}
              error={!!errors.nome}
              helperText={errors.nome}
              autoFocus
              required
              disabled={disabled}
              className="sm:col-span-6"
            />
            <TextField
              label="E-mail"
              type="email"
              value={values.email}
              onChange={(event) => setField('email', event.target.value)}
              error={!!errors.email}
              helperText={errors.email}
              autoComplete="off"
              required
              disabled={disabled}
              className="sm:col-span-6"
            />
            <TextField
              label="Senha"
              type="password"
              value={values.senha}
              onChange={(event) => setField('senha', event.target.value)}
              error={!!errors.senha}
              helperText={errors.senha ?? 'Repasse a senha ao usuário.'}
              autoComplete="new-password"
              required
              disabled={disabled}
              className="sm:col-span-6"
            />
          </FormSection>

          <FormSection
            title="Permissões"
            description="O que este usuário pode fazer além do dia a dia. Dá para mudar depois."
            icon={<KeyOutlinedIcon fontSize="small" />}
          >
            <div className="flex flex-col sm:col-span-6">
              {catalogo.map((permissao) => (
                <FormControlLabel
                  key={permissao.codigo}
                  control={
                    <Checkbox
                      checked={values.permissoes.includes(permissao.codigo)}
                      onChange={(_event, checked) => togglePermissao(permissao.codigo, checked)}
                      disabled={disabled}
                    />
                  }
                  label={permissao.descricao}
                />
              ))}
            </div>
          </FormSection>

          {server.message && (
            <Alert severity="error" role="alert">
              {server.message}
            </Alert>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line bg-surface-subtle px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <Button variant="outlined" size="large" onClick={onClose} disabled={disabled}>
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={disabled}
          loadingPosition="start"
        >
          {disabled ? 'Cadastrando...' : 'Cadastrar usuário'}
        </Button>
      </div>
    </form>
  )
}

export default UsuarioForm
