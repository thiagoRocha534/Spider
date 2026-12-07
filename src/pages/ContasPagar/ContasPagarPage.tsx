import { useAtom } from 'jotai'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Button from '@mui/material/Button'
import type { GridColDef } from '@mui/x-data-grid'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import TaskAltRoundedIcon from '@mui/icons-material/TaskAltRounded'
import ActionIcon from '../../components/ActionIcon/ActionIcon'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import DataTable from '../../components/DataTable/DataTable'
import MobileCard from '../../components/DataTable/MobileCard'
import { PAGE_SIZE } from '../../components/DataTable/gridStyles'
import DateRangeFields from '../../components/DateRangeFields/DateRangeFields'
import EmptyState from '../../components/EmptyState/EmptyState'
import FilterSelect from '../../components/FilterSelect/FilterSelect'
import PageHeader from '../../components/PageHeader/PageHeader'
import SearchField from '../../components/SearchField/SearchField'
import SideDrawer from '../../components/SideDrawer/SideDrawer'
import { ContaStatusBadge, FormaPagamentoBadge } from '../../components/StatusBadge/StatusBadge'
import { useDialogTarget } from '../../hooks/useDialogTarget'
import { useDrawerTarget } from '../../hooks/useDrawerTarget'
import {
  contasPagarKeys,
  deleteContaPagar,
  listContasPagar,
  toContaPagarInput,
  updateContaPagar,
} from '../../services/contasPagar'
import type { ContaPagar } from '../../services/contasPagar'
import type { StatusContaPagar } from '../../services/types'
import { contasPagarFiltersAtom } from '../../store'
import type { ContasPagarFilters } from '../../store'
import { errorMessage, notifyError } from '../../utils/errors'
import { formatDate } from '../../utils/formatDate'
import { formatBRL } from '../../utils/money'
import { today } from '../../utils/today'
import ContaPagarForm from './ContaPagarForm'

const STATUS_OPTIONS: { value: StatusContaPagar | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'PENDENTE', label: 'Pendente' },
  { value: 'VENCIDO', label: 'Vencido' },
  { value: 'PAGO', label: 'Pago' },
]

type ColumnActions = {
  onEdit: (row: ContaPagar) => void
  onPay: (row: ContaPagar) => void
  onDelete: (row: ContaPagar) => void
}

function contaPagarColumns({ onEdit, onPay, onDelete }: ColumnActions): GridColDef<ContaPagar>[] {
  return [
    {
      field: 'titulo',
      headerName: 'Conta',
      flex: 1.4,
      minWidth: 200,
      renderCell: ({ row }) => (
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <span className="truncate font-semibold">{row.titulo}</span>
          <span className="truncate text-[12.5px] text-content-muted">
            Nota {row.notaProduto}
            {row.descricao && ` · ${row.descricao}`}
          </span>
        </div>
      ),
    },
    {
      field: 'formaPagamento',
      headerName: 'Forma',
      width: 110,
      renderCell: ({ row }) => <FormaPagamentoBadge forma={row.formaPagamento} />,
    },
    {
      field: 'dataVencimento',
      headerName: 'Vencimento',
      width: 116,
      renderCell: ({ row }) => (
        <span
          className={`tabular-nums ${row.status === 'VENCIDO' ? 'font-semibold text-red-700' : 'text-content-muted'}`}
        >
          {formatDate(row.dataVencimento)}
        </span>
      ),
    },
    {
      field: 'valorFatura',
      headerName: 'Valor',
      width: 120,
      align: 'right',
      headerAlign: 'right',
      cellClassName: 'cell-strong',
      valueFormatter: (value: number) => formatBRL(value),
    },
    {
      field: 'dataPagamento',
      headerName: 'Pagamento',
      width: 132,
      renderCell: ({ row }) =>
        row.dataPagamento ? (
          <div className="flex flex-col justify-center gap-0.5 leading-tight tabular-nums">
            <span>{formatBRL(row.valorPago)}</span>
            <span className="text-[12.5px] text-content-muted">
              {formatDate(row.dataPagamento)}
            </span>
          </div>
        ) : (
          <span className="text-content-subtle">—</span>
        ),
    },
    {
      field: 'status',
      headerName: 'Status',
      width: 112,
      renderCell: ({ row }) => <ContaStatusBadge status={row.status} />,
    },
    {
      field: 'actions',
      headerName: 'Ações',
      renderHeader: () => <span className="sr-only">Ações</span>,
      width: 120,
      align: 'right',
      renderCell: ({ row }) => (
        <div className="row-actions flex h-full items-center justify-end gap-0.5">
          {row.status !== 'PAGO' && (
            <ActionIcon
              label="Marcar como paga"
              icon={<TaskAltRoundedIcon fontSize="small" />}
              onClick={() => onPay(row)}
            />
          )}
          <ActionIcon
            label="Editar conta"
            icon={<EditOutlinedIcon fontSize="small" />}
            onClick={() => onEdit(row)}
          />
          <ActionIcon
            label="Excluir conta"
            icon={<DeleteOutlineRoundedIcon fontSize="small" />}
            tone="danger"
            onClick={() => onDelete(row)}
          />
        </div>
      ),
    },
  ]
}

/**
 * Contas a pagar: CRUD em /contas-a-pagar. O status (Pago, Pendente, Vencido)
 * é calculado pelo backend e colorido na lista.
 */
function ContasPagarPage() {
  const queryClient = useQueryClient()
  const [filters, setFilters] = useAtom(contasPagarFiltersAtom)
  const drawer = useDrawerTarget<ContaPagar>()
  const deleteDialog = useDialogTarget<ContaPagar>()
  const payDialog = useDialogTarget<ContaPagar>()

  function applyFilter(patch: Partial<Omit<ContasPagarFilters, 'page'>>) {
    setFilters((current) => ({ ...current, ...patch, page: 0 }))
  }

  const hasFilters =
    filters.busca !== '' || filters.status !== '' || filters.de !== '' || filters.ate !== ''
  const params = { ...filters, size: PAGE_SIZE }

  const query = useQuery({
    queryKey: contasPagarKeys.list(params),
    queryFn: ({ signal }) => listContasPagar(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteContaPagar(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: contasPagarKeys.all })
      toast.success('Conta excluída.')
      deleteDialog.hide()
    },
    onError: (error) => notifyError(error, 'Erro inesperado ao excluir a conta, tente novamente.'),
  })

  /** Pagamento total com a data de hoje, sem abrir o formulário. */
  const pay = useMutation({
    mutationFn: (conta: ContaPagar) =>
      updateContaPagar(conta.id, {
        ...toContaPagarInput(conta),
        dataPagamento: today(),
        valorPago: conta.valorFatura,
      }),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: contasPagarKeys.all })
      toast.success(`"${saved.titulo}" marcada como paga.`)
      payDialog.hide()
    },
    onError: (error) => notifyError(error, 'Erro inesperado ao registrar o pagamento.'),
  })

  const clearFilters = () => applyFilter({ busca: '', status: '', de: '', ate: '' })

  return (
    <>
      <PageHeader
        title="Contas a pagar"
        description="Notas e faturas da loja. Clique em uma conta para editar ou registrar o pagamento."
        actions={
          <Button
            variant="contained"
            size="large"
            startIcon={<AddRoundedIcon />}
            onClick={drawer.openNew}
          >
            Nova conta
          </Button>
        }
      />

      <DataTable
        ariaLabel="Lista de contas a pagar"
        rows={query.data?.content ?? []}
        columns={contaPagarColumns({
          onEdit: drawer.openEdit,
          onPay: payDialog.show,
          onDelete: deleteDialog.show,
        })}
        totalElements={query.data?.totalElements ?? 0}
        totalPages={query.data?.totalPages ?? 0}
        page={filters.page}
        onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
        isPending={query.isPending}
        isFetching={query.isFetching}
        error={query.isError ? errorMessage(query.error, 'Erro ao carregar as contas.') : null}
        onRetry={() => void query.refetch()}
        onRowClick={drawer.openEdit}
        countLabel={(total) => `${total} ${total === 1 ? 'conta' : 'contas'}`}
        toolbar={
          <>
            <SearchField
              value={filters.busca}
              onSearch={(busca) => applyFilter({ busca })}
              placeholder="Buscar por título, nota ou descrição"
              ariaLabel="Buscar contas a pagar"
              loading={query.isFetching && filters.busca !== ''}
              className="w-full sm:max-w-80"
            />
            <FilterSelect
              label="Status"
              value={filters.status}
              options={STATUS_OPTIONS}
              onChange={(status) => applyFilter({ status })}
              className="sm:w-36"
            />
            <DateRangeFields
              de={filters.de}
              ate={filters.ate}
              subject="vencimento"
              onChange={(range) => applyFilter(range)}
            />
            {hasFilters && (
              <Button variant="text" onClick={clearFilters}>
                Limpar filtros
              </Button>
            )}
          </>
        }
        emptyState={
          hasFilters ? (
            <EmptyState
              icon={<SearchOffRoundedIcon />}
              title="Nenhuma conta encontrada"
              description="Tente outro termo ou limpe os filtros."
              action={
                <Button variant="outlined" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<ReceiptLongOutlinedIcon />}
              title="Nenhuma conta ainda"
              description="Cadastre as notas e faturas a pagar para acompanhar os vencimentos."
              action={
                <Button variant="outlined" onClick={drawer.openNew}>
                  Nova conta
                </Button>
              }
            />
          )
        }
        renderCard={(row) => (
          <MobileCard
            onClick={() => drawer.openEdit(row)}
            actions={
              row.status !== 'PAGO' && (
                <ActionIcon
                  label="Marcar como paga"
                  icon={<TaskAltRoundedIcon fontSize="small" />}
                  onClick={() => payDialog.show(row)}
                />
              )
            }
          >
            <span className="truncate font-semibold">{row.titulo}</span>
            <span className="truncate text-xs text-content-muted">Nota {row.notaProduto}</span>
            <div className="flex flex-wrap items-center gap-2 text-xs text-content-muted tabular-nums">
              <span>Vence {formatDate(row.dataVencimento)}</span>
              <strong className="text-deep-black">{formatBRL(row.valorFatura)}</strong>
              <FormaPagamentoBadge forma={row.formaPagamento} />
              <ContaStatusBadge status={row.status} />
            </div>
          </MobileCard>
        )}
      />

      <SideDrawer
        open={drawer.open}
        onClose={drawer.close}
        titleId="conta-pagar-drawer-title"
        title={drawer.target ? 'Editar conta' : 'Nova conta a pagar'}
        subtitle={
          drawer.target
            ? `${drawer.target.titulo} · Nota ${drawer.target.notaProduto}`
            : 'Preencha os dados da nota e o vencimento.'
        }
      >
        <ContaPagarForm
          key={drawer.session}
          conta={drawer.target ?? undefined}
          onClose={drawer.close}
        />
      </SideDrawer>

      <ConfirmDialog
        open={payDialog.open}
        tone="primary"
        icon={<TaskAltRoundedIcon sx={{ fontSize: 34 }} />}
        title="Marcar como paga?"
        description={
          payDialog.target && (
            <>
              Registra o pagamento de <strong>{formatBRL(payDialog.target.valorFatura)}</strong>{' '}
              hoje ({formatDate(today())}) para <strong>{payDialog.target.titulo}</strong>. Para
              outro valor ou data, edite a conta.
            </>
          )
        }
        confirmLabel="Marcar como paga"
        pendingLabel="Salvando..."
        pending={pay.isPending}
        onConfirm={() => payDialog.target && pay.mutate(payDialog.target)}
        onClose={payDialog.hide}
        onExited={() => pay.reset()}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        title="Excluir conta?"
        description={
          deleteDialog.target && (
            <>
              A conta <strong>{deleteDialog.target.titulo}</strong> (nota{' '}
              {deleteDialog.target.notaProduto}) será excluída. Essa ação não pode ser desfeita.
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

export default ContasPagarPage
