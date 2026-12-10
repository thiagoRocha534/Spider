import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined'
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined'
import VerifiedUserOutlinedIcon from '@mui/icons-material/VerifiedUserOutlined'
import EmptyState from '../../components/EmptyState/EmptyState'
import PageHeader from '../../components/PageHeader/PageHeader'
import SideDrawer from '../../components/SideDrawer/SideDrawer'
import { Badge } from '../../components/StatusBadge/StatusBadge'
import { useDrawerTarget } from '../../hooks/useDrawerTarget'
import { usePermissions } from '../../hooks/usePermissions'
import type { Permissao, UsuarioDetalhe } from '../../services/auth'
import {
  listPermissoes,
  listUsuarios,
  updatePermissoes,
  usuarioKeys,
} from '../../services/usuarios'
import type { PermissaoInfo } from '../../services/usuarios'
import { errorMessage, notifyError } from '../../utils/errors'
import UsuarioForm from './UsuarioForm'

function usuarioName(usuario: UsuarioDetalhe) {
  return usuario.nome?.trim() || usuario.email
}

/** "Cadastrar produto novo" -> "cadastrar produto novo", sem mexer em siglas como OS. */
function lowerFirst(text: string) {
  return text.charAt(0).toLowerCase() + text.slice(1)
}

type Toggle = {
  permissao: PermissaoInfo
  liberar: boolean
  permissoes: Permissao[]
}

type UsuarioCardProps = {
  usuario: UsuarioDetalhe
  catalogo: PermissaoInfo[]
  isSelf: boolean
}

/**
 * Card de um usuário. No comum, uma chave por permissão: cada clique já salva
 * (PUT com o conjunto inteiro) e vale na próxima ação dele, sem novo login.
 */
function UsuarioCard({ usuario, catalogo, isSelf }: UsuarioCardProps) {
  const queryClient = useQueryClient()
  const isMaster = usuario.perfil === 'MASTER'
  const nome = usuarioName(usuario)
  const titleId = `usuario-${usuario.id}-nome`

  const save = useMutation({
    mutationFn: ({ permissoes }: Toggle) => updatePermissoes(usuario.id, permissoes),
    onSuccess: (atualizado, { permissao, liberar }) => {
      queryClient.setQueryData<UsuarioDetalhe[]>(usuarioKeys.list, (lista) =>
        lista?.map((atual) => (atual.id === atualizado.id ? atualizado : atual)),
      )
      const acao = lowerFirst(permissao.descricao)
      toast.success(liberar ? `${nome} agora pode ${acao}.` : `${nome} não pode mais ${acao}.`)
    },
    onError: (error) => {
      // 404: o usuário sumiu nesse meio-tempo. Recarrega a lista.
      void queryClient.invalidateQueries({ queryKey: usuarioKeys.list })
      notifyError(error, 'Erro inesperado ao salvar a permissão, tente novamente.')
    },
  })

  // Enquanto salva, a chave já mostra o novo estado; se der erro, volta sozinha.
  const permissoes = save.isPending ? save.variables.permissoes : usuario.permissoes

  function toggle(permissao: PermissaoInfo, liberar: boolean) {
    const proximas = catalogo
      .map((item) => item.codigo)
      .filter((codigo) => (codigo === permissao.codigo ? liberar : permissoes.includes(codigo)))
    save.mutate({ permissao, liberar, permissoes: proximas })
  }

  const liberadas = catalogo.filter((item) => permissoes.includes(item.codigo)).length

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <div
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-light-red text-[15px] font-semibold text-spider-red uppercase"
        >
          {nome.charAt(0)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id={titleId} className="truncate text-base font-semibold tracking-tight">
            {nome}
            {isSelf && <span className="font-normal text-content-muted"> (você)</span>}
          </h2>
          <span className="truncate text-[13px] text-content-muted">{usuario.email}</span>
        </div>
        <Badge tone={isMaster ? 'red' : 'slate'}>{isMaster ? 'Master' : 'Comum'}</Badge>
      </div>

      {isMaster ? (
        <p className="flex items-center gap-2 rounded-xl bg-surface-subtle px-4 py-3 text-sm text-content-muted">
          <VerifiedUserOutlinedIcon fontSize="small" aria-hidden="true" />
          Tem todas as permissões. O master não pode ser limitado.
        </p>
      ) : (
        <div className="flex flex-col">
          <span className="mb-1 text-[13px] text-content-muted">
            {liberadas} de {catalogo.length} permissões liberadas
          </span>
          <ul className="divide-y divide-line">
            {catalogo.map((permissao) => (
              <li key={permissao.codigo}>
                <FormControlLabel
                  labelPlacement="start"
                  label={permissao.descricao}
                  control={
                    <Switch
                      checked={permissoes.includes(permissao.codigo)}
                      onChange={(_event, checked) => toggle(permissao, checked)}
                      disabled={save.isPending}
                    />
                  }
                  sx={{ m: 0, py: 0.75, width: '100%', justifyContent: 'space-between', gap: 2 }}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

/**
 * Usuários (só master): quem usa o sistema e o que o comum pode fazer além do
 * dia a dia. A rota é protegida pelo RequireMaster e a API responde 403 para
 * qualquer outro perfil.
 */
function UsuariosPage() {
  const drawer = useDrawerTarget<never>()
  const { usuario: atual } = usePermissions()

  const usuarios = useQuery({
    queryKey: usuarioKeys.list,
    queryFn: ({ signal }) => listUsuarios(signal),
    staleTime: 0,
  })

  // O catálogo só muda com deploy.
  const catalogo = useQuery({
    queryKey: usuarioKeys.permissoes,
    queryFn: ({ signal }) => listPermissoes(signal),
    staleTime: Infinity,
  })

  const lista = usuarios.data
  const permissoes = catalogo.data
  const error = usuarios.error ?? catalogo.error

  function retry() {
    if (usuarios.isError) void usuarios.refetch()
    if (catalogo.isError) void catalogo.refetch()
  }

  let content
  if (lista && permissoes) {
    const comuns = lista.filter((usuario) => usuario.perfil === 'COMUM')
    content = (
      <>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {lista.map((usuario) => (
            <UsuarioCard
              key={usuario.id}
              usuario={usuario}
              catalogo={permissoes}
              isSelf={usuario.id === atual?.id}
            />
          ))}
        </div>
        {comuns.length === 0 && (
          <div className="rounded-2xl border border-line bg-surface">
            <EmptyState
              icon={<GroupOutlinedIcon />}
              title="Nenhum usuário comum ainda"
              description="Cadastre quem vai usar o sistema no dia a dia e escolha o que cada um pode fazer."
              action={
                <Button variant="outlined" onClick={drawer.openNew}>
                  Novo usuário
                </Button>
              }
            />
          </div>
        )}
      </>
    )
  } else if (error) {
    content = (
      <div className="rounded-2xl border border-line bg-surface">
        <EmptyState
          tone="error"
          icon={<GroupOutlinedIcon />}
          title="Não foi possível carregar os usuários"
          description={errorMessage(error, 'Verifique a conexão e tente de novo.')}
          action={
            <Button variant="outlined" onClick={retry}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    )
  } else {
    content = (
      <div
        className="flex items-center justify-center py-24"
        role="status"
        aria-label="Carregando usuários"
      >
        <CircularProgress />
      </div>
    )
  }

  return (
    <>
      <PageHeader
        title="Usuários"
        description="Cadastre quem usa o sistema e escolha o que cada usuário comum pode fazer com produtos, estoque e descontos."
        actions={
          <Button
            variant="contained"
            size="large"
            startIcon={<PersonAddAlt1OutlinedIcon />}
            onClick={drawer.openNew}
            disabled={!catalogo.data}
          >
            Novo usuário
          </Button>
        }
      />

      {content}

      <SideDrawer
        open={drawer.open}
        onClose={drawer.close}
        titleId="usuario-drawer-title"
        title="Novo usuário"
        subtitle="O usuário entra como comum. As permissões podem ser mudadas depois."
      >
        {catalogo.data && (
          <UsuarioForm key={drawer.session} catalogo={catalogo.data} onClose={drawer.close} />
        )}
      </SideDrawer>
    </>
  )
}

export default UsuariosPage
