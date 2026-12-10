import { useAtom } from 'jotai'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import type { GridColDef } from '@mui/x-data-grid'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import ActionIcon from '../../components/ActionIcon/ActionIcon'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import DataTable from '../../components/DataTable/DataTable'
import MobileCard from '../../components/DataTable/MobileCard'
import { PAGE_SIZE } from '../../components/DataTable/gridStyles'
import EmptyState from '../../components/EmptyState/EmptyState'
import PageHeader from '../../components/PageHeader/PageHeader'
import ProdutoFoto from '../../components/ProdutoFoto/ProdutoFoto'
import SearchField from '../../components/SearchField/SearchField'
import SideDrawer from '../../components/SideDrawer/SideDrawer'
import { StockBadge } from '../../components/StatusBadge/StatusBadge'
import { useDialogTarget } from '../../hooks/useDialogTarget'
import { useDrawerTarget } from '../../hooks/useDrawerTarget'
import { usePermissions } from '../../hooks/usePermissions'
import { deleteProduto, getProduto, listProdutos, produtoKeys } from '../../services/produtos'
import type { Produto } from '../../services/produtos'
import { produtosFiltersAtom } from '../../store'
import { errorMessage, notifyError } from '../../utils/errors'
import { formatBRL } from '../../utils/money'
import ProdutoForm from './ProdutoForm'

const THUMB = 'size-10 rounded-lg border border-line'

function produtoName(produto: Produto) {
  return produto.descricao || produto.codigo
}

type ColumnActions = {
  onEdit: (row: Produto) => void
  /** Ausente quando o usuário não pode excluir: o botão nem aparece. */
  onDelete?: (row: Produto) => void
}

function produtoColumns({ onEdit, onDelete }: ColumnActions): GridColDef<Produto>[] {
  return [
    {
      field: 'fotos',
      headerName: 'Foto',
      renderHeader: () => <span className="sr-only">Foto</span>,
      width: 64,
      renderCell: ({ row }) => (
        <ProdutoFoto produtoId={row.id} fotoId={row.fotos[0]?.id} alt="" className={THUMB} />
      ),
    },
    {
      field: 'descricao',
      headerName: 'Produto',
      flex: 1.6,
      minWidth: 200,
      renderCell: ({ row }) => (
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <span className="truncate font-semibold">{produtoName(row)}</span>
          <span className="truncate text-[12.5px] text-content-muted">
            {[row.marca, row.fornecedor].filter(Boolean).join(' · ') || '—'}
          </span>
        </div>
      ),
    },
    {
      field: 'codigo',
      headerName: 'Código',
      width: 130,
      renderCell: ({ value }) => <span className="truncate font-mono text-[13px]">{value}</span>,
    },
    {
      field: 'valorAVista',
      headerName: 'Valor à vista',
      width: 130,
      align: 'right',
      headerAlign: 'right',
      cellClassName: 'cell-strong',
      valueFormatter: (value: number) => formatBRL(value),
    },
    {
      field: 'quantidadeAtual',
      headerName: 'Estoque',
      width: 130,
      renderCell: ({ row }) => <StockBadge quantidade={row.quantidadeAtual} />,
    },
    {
      field: 'actions',
      headerName: 'Ações',
      renderHeader: () => <span className="sr-only">Ações</span>,
      width: 92,
      align: 'right',
      renderCell: ({ row }) => (
        <div className="row-actions flex h-full items-center justify-end gap-0.5">
          <ActionIcon
            label="Editar produto"
            icon={<EditOutlinedIcon fontSize="small" />}
            onClick={() => onEdit(row)}
          />
          {onDelete && (
            <ActionIcon
              label="Excluir produto"
              icon={<DeleteOutlineRoundedIcon fontSize="small" />}
              tone="danger"
              onClick={() => onDelete(row)}
            />
          )}
        </div>
      ),
    },
  ]
}

/**
 * Carrega o produto (com as fotos atuais) antes de montar o formulário de
 * edição: ele lê os dados só ao montar.
 */
function EditProduto({ id, onClose }: { id: number; onClose: () => void }) {
  const query = useQuery({
    queryKey: produtoKeys.detail(id),
    queryFn: ({ signal }) => getProduto(id, signal),
    staleTime: 0,
  })

  if (query.isError) {
    return (
      <div className="p-5 sm:p-6">
        <Alert
          severity="error"
          role="alert"
          action={
            <Button color="inherit" size="small" onClick={() => void query.refetch()}>
              Tentar novamente
            </Button>
          }
        >
          {errorMessage(query.error, 'Não foi possível carregar o produto.')}
        </Alert>
      </div>
    )
  }

  if (!query.data || !query.isFetchedAfterMount) {
    return (
      <div
        className="flex flex-1 items-center justify-center"
        role="status"
        aria-label="Carregando produto"
      >
        <CircularProgress />
      </div>
    )
  }

  return <ProdutoForm produto={query.data} onClose={onClose} />
}

/** Produtos: catálogo e estoque (GET /produtos, paginado no servidor). */
function ProdutosPage() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useAtom(produtosFiltersAtom)
  const drawer = useDrawerTarget<Produto>()
  const deleteDialog = useDialogTarget<Produto>()
  const { can } = usePermissions()
  const podeCadastrar = can('CADASTRAR_PRODUTO')
  const podeExcluir = can('EXCLUIR_PRODUTO')

  const params = { busca: filters.busca, page: filters.page, size: PAGE_SIZE }

  const query = useQuery({
    queryKey: produtoKeys.list(params),
    queryFn: ({ signal }) => listProdutos(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteProduto(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: produtoKeys.all })
      toast.success('Produto excluído.')
      deleteDialog.hide()
    },
    // 409: produto usado em OS ou orçamento. A mensagem do backend explica.
    onError: (error) =>
      notifyError(error, 'Erro inesperado ao excluir o produto, tente novamente.'),
  })

  const search = (busca: string) => setFilters({ busca, page: 0 })

  return (
    <>
      <PageHeader
        title="Produtos"
        description="Catálogo e estoque da loja. Clique em um produto para editar."
        actions={
          podeCadastrar && (
            <Button
              variant="contained"
              size="large"
              startIcon={<AddRoundedIcon />}
              onClick={drawer.openNew}
            >
              Novo produto
            </Button>
          )
        }
      />

      <DataTable
        ariaLabel="Lista de produtos"
        rows={query.data?.content ?? []}
        columns={produtoColumns({
          onEdit: drawer.openEdit,
          onDelete: podeExcluir ? deleteDialog.show : undefined,
        })}
        totalElements={query.data?.totalElements ?? 0}
        totalPages={query.data?.totalPages ?? 0}
        page={filters.page}
        onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
        isPending={query.isPending}
        isFetching={query.isFetching}
        error={query.isError ? errorMessage(query.error, 'Erro ao carregar os produtos.') : null}
        onRetry={() => void query.refetch()}
        onRowClick={drawer.openEdit}
        countLabel={(total) => `${total} ${total === 1 ? 'produto' : 'produtos'}`}
        toolbar={
          <SearchField
            value={filters.busca}
            onSearch={search}
            placeholder="Buscar por código, descrição, fornecedor ou marca"
            ariaLabel="Buscar produtos"
            loading={query.isFetching && filters.busca !== ''}
            className="w-full sm:max-w-105"
          />
        }
        emptyState={
          filters.busca ? (
            <EmptyState
              icon={<SearchOffRoundedIcon />}
              title="Nenhum produto encontrado"
              description="Tente outro termo ou limpe a busca para ver todos."
              action={
                <Button variant="outlined" onClick={() => search('')}>
                  Limpar busca
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<Inventory2OutlinedIcon />}
              title="Nenhum produto ainda"
              description={
                podeCadastrar
                  ? 'Cadastre o primeiro produto para usá-lo em OS e orçamentos.'
                  : 'Os produtos cadastrados pelo master aparecem aqui.'
              }
              action={
                podeCadastrar && (
                  <Button variant="outlined" onClick={drawer.openNew}>
                    Novo produto
                  </Button>
                )
              }
            />
          )
        }
        renderCard={(row) => (
          <MobileCard
            onClick={() => drawer.openEdit(row)}
            actions={
              podeExcluir && (
                <ActionIcon
                  label="Excluir produto"
                  icon={<DeleteOutlineRoundedIcon fontSize="small" />}
                  tone="danger"
                  onClick={() => deleteDialog.show(row)}
                />
              )
            }
          >
            <div className="flex items-center gap-3">
              <ProdutoFoto produtoId={row.id} fotoId={row.fotos[0]?.id} alt="" className={THUMB} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate font-semibold">{produtoName(row)}</span>
                <span className="truncate font-mono text-xs text-content-muted">{row.codigo}</span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <strong className="tabular-nums">{formatBRL(row.valorAVista)}</strong>
                  <StockBadge quantidade={row.quantidadeAtual} />
                </div>
              </div>
            </div>
          </MobileCard>
        )}
      />

      <SideDrawer
        open={drawer.open}
        onClose={drawer.close}
        titleId="produto-drawer-title"
        title={drawer.target ? 'Editar produto' : 'Novo produto'}
        subtitle={
          drawer.target
            ? `${produtoName(drawer.target)} · ${drawer.target.codigo}`
            : 'Preencha a identificação, o preço, o estoque e as fotos.'
        }
      >
        {drawer.target ? (
          <EditProduto key={drawer.session} id={drawer.target.id} onClose={drawer.close} />
        ) : (
          <ProdutoForm key={drawer.session} onClose={drawer.close} />
        )}
      </SideDrawer>

      <ConfirmDialog
        open={deleteDialog.open}
        title="Excluir produto?"
        description={
          deleteDialog.target && (
            <>
              O produto <strong>{produtoName(deleteDialog.target)}</strong> (
              {deleteDialog.target.codigo}) será excluído com as fotos. Produtos usados em OS ou
              orçamentos não podem ser excluídos.
            </>
          )
        }
        confirmLabel="Excluir"
        pendingLabel="Excluindo..."
        pending={remove.isPending}
        onConfirm={() => deleteDialog.target && remove.mutate(deleteDialog.target.id)}
        onClose={deleteDialog.hide}
        onExited={() => remove.reset()}
      />
    </>
  )
}

export default ProdutosPage
