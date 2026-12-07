import { useAtom } from 'jotai'
import { useNavigate } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Button from '@mui/material/Button'
import type { GridColDef } from '@mui/x-data-grid'
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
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
import PlateChip from '../../components/PlateChip/PlateChip'
import SearchField from '../../components/SearchField/SearchField'
import { PaymentStatusBadge } from '../../components/StatusBadge/StatusBadge'
import { formatNumero } from '../../constants/labels'
import { useDialogTarget } from '../../hooks/useDialogTarget'
import { atendimentoKeys, marcarAtendimentoComoPago } from '../../services/atendimentos'
import { contasReceberKeys, listContasReceber } from '../../services/contasReceber'
import type { ContaReceber } from '../../services/contasReceber'
import type { StatusPagamento } from '../../services/types'
import { contasReceberFiltersAtom } from '../../store'
import type { ContasReceberFilters } from '../../store'
import { errorMessage, notifyError } from '../../utils/errors'
import { formatDate } from '../../utils/formatDate'
import { maskCpf, maskPhone } from '../../utils/masks'
import { formatBRL } from '../../utils/money'

const STATUS_OPTIONS: { value: StatusPagamento; label: string }[] = [
  { value: 'A_RECEBER', label: 'A receber' },
  { value: 'PAGO', label: 'Pagas' },
]

type ColumnActions = {
  onOpen: (row: ContaReceber) => void
  onPay: (row: ContaReceber) => void
}

function contaReceberColumns({ onOpen, onPay }: ColumnActions): GridColDef<ContaReceber>[] {
  return [
    {
      field: 'numero',
      headerName: 'OS',
      width: 72,
      valueFormatter: (value: number) => formatNumero(value),
      cellClassName: 'cell-muted',
    },
    {
      field: 'dataServico',
      headerName: 'Data do serviço',
      width: 124,
      valueFormatter: (value: string | null) => (value ? formatDate(value) : '—'),
      cellClassName: 'cell-muted',
    },
    {
      field: 'cliente',
      headerName: 'Cliente',
      flex: 1.3,
      minWidth: 190,
      renderCell: ({ row }) => (
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <span className="truncate font-semibold">{row.cliente || '—'}</span>
          <span className="truncate text-[12.5px] text-content-muted tabular-nums">
            {[row.cpf && `CPF ${maskCpf(row.cpf)}`, row.telefone && maskPhone(row.telefone)]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      ),
    },
    {
      field: 'veiculo',
      headerName: 'Veículo',
      flex: 1,
      minWidth: 160,
      renderCell: ({ row }) => (
        <div className="flex min-w-0 items-center gap-2">
          <PlateChip plate={row.placa} />
          <span className="truncate text-content-muted">
            {row.veiculo}
            {row.cor && ` · ${row.cor}`}
          </span>
        </div>
      ),
    },
    {
      field: 'valorTotal',
      headerName: 'Valor',
      width: 120,
      align: 'right',
      headerAlign: 'right',
      cellClassName: 'cell-strong',
      valueFormatter: (value: number) => formatBRL(value),
    },
    {
      field: 'statusPagamento',
      headerName: 'Status',
      width: 116,
      renderCell: ({ row }) => <PaymentStatusBadge status={row.statusPagamento} />,
    },
    {
      field: 'actions',
      headerName: 'Ações',
      renderHeader: () => <span className="sr-only">Ações</span>,
      width: 92,
      align: 'right',
      renderCell: ({ row }) => (
        <div className="row-actions flex h-full items-center justify-end gap-0.5">
          {row.statusPagamento === 'A_RECEBER' && (
            <ActionIcon
              label="Marcar como pago"
              icon={<TaskAltRoundedIcon fontSize="small" />}
              onClick={() => onPay(row)}
            />
          )}
          <ActionIcon
            label="Abrir OS"
            icon={<OpenInNewRoundedIcon fontSize="small" />}
            onClick={() => onOpen(row)}
          />
        </div>
      ),
    },
  ]
}

/**
 * Contas a receber: as OS com pagamento "A receber" (GET /contas-a-receber).
 * Não há baixa própria: "Marcar como pago" regrava a OS com status PAGO e ela
 * sai da lista padrão. Clicar numa linha abre a OS completa.
 */
function ContasReceberPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useAtom(contasReceberFiltersAtom)
  const payDialog = useDialogTarget<ContaReceber>()

  function applyFilter(patch: Partial<Omit<ContasReceberFilters, 'page'>>) {
    setFilters((current) => ({ ...current, ...patch, page: 0 }))
  }

  const hasFilters =
    filters.busca !== '' || filters.cliente !== '' || filters.de !== '' || filters.ate !== ''
  const params = { ...filters, size: PAGE_SIZE }

  const query = useQuery({
    queryKey: contasReceberKeys.list(params),
    queryFn: ({ signal }) => listContasReceber(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const pay = useMutation({
    mutationFn: (id: number) => marcarAtendimentoComoPago(id),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: contasReceberKeys.all })
      void queryClient.invalidateQueries({ queryKey: ['atendimentos', 'list'] })
      queryClient.setQueryData(atendimentoKeys.detail(saved.id), saved)
      toast.success(`OS ${formatNumero(saved.numero)} marcada como paga.`)
      payDialog.hide()
    },
    onError: (error) => notifyError(error, 'Erro inesperado ao marcar como paga, tente novamente.'),
  })

  const open = (row: ContaReceber) => navigate(`/atendimentos/${row.id}`)
  const clearFilters = () => applyFilter({ busca: '', cliente: '', de: '', ate: '' })
  const receiving = filters.status === 'A_RECEBER'

  return (
    <>
      <PageHeader
        title="Contas a receber"
        description="Ordens de serviço com pagamento pendente. Ao receber, marque a OS como paga."
      />

      <DataTable
        ariaLabel="Lista de contas a receber"
        rows={query.data?.content ?? []}
        columns={contaReceberColumns({ onOpen: open, onPay: payDialog.show })}
        totalElements={query.data?.totalElements ?? 0}
        totalPages={query.data?.totalPages ?? 0}
        page={filters.page}
        onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
        isPending={query.isPending}
        isFetching={query.isFetching}
        error={query.isError ? errorMessage(query.error, 'Erro ao carregar as contas.') : null}
        onRetry={() => void query.refetch()}
        onRowClick={open}
        countLabel={(total) =>
          `${total} ${total === 1 ? 'conta' : 'contas'} ${receiving ? 'a receber' : 'pagas'}`
        }
        toolbar={
          <>
            <SearchField
              value={filters.busca}
              onSearch={(busca) => applyFilter({ busca })}
              placeholder="Buscar por cliente, CPF, veículo ou placa"
              ariaLabel="Buscar contas a receber"
              loading={query.isFetching && filters.busca !== ''}
              className="w-full sm:max-w-80"
            />
            <SearchField
              value={filters.cliente}
              onSearch={(cliente) => applyFilter({ cliente })}
              placeholder="Nome do cliente"
              ariaLabel="Filtrar por cliente"
              className="w-full sm:w-48"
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
              icon={<PaymentsOutlinedIcon />}
              title={receiving ? 'Nada a receber' : 'Nenhuma conta paga'}
              description={
                receiving
                  ? 'Toda OS salva como "A receber" aparece aqui até ser marcada como paga.'
                  : 'As OS marcadas como pagas aparecem aqui.'
              }
            />
          )
        }
        renderCard={(row) => (
          <MobileCard
            onClick={() => open(row)}
            actions={
              row.statusPagamento === 'A_RECEBER' && (
                <ActionIcon
                  label="Marcar como pago"
                  icon={<TaskAltRoundedIcon fontSize="small" />}
                  onClick={() => payDialog.show(row)}
                />
              )
            }
          >
            <span className="truncate font-semibold">{row.cliente || '—'}</span>
            <span className="truncate text-xs text-content-muted tabular-nums">
              CPF {maskCpf(row.cpf)} · {maskPhone(row.telefone)}
            </span>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <PlateChip plate={row.placa} />
              <span className="truncate text-content-muted">{row.veiculo}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-content-muted tabular-nums">
              <span>
                {formatNumero(row.numero)} · {formatDate(row.dataServico)}
              </span>
              <strong className="text-deep-black">{formatBRL(row.valorTotal)}</strong>
              <PaymentStatusBadge status={row.statusPagamento} />
            </div>
          </MobileCard>
        )}
      />

      <ConfirmDialog
        open={payDialog.open}
        tone="primary"
        icon={<TaskAltRoundedIcon sx={{ fontSize: 34 }} />}
        title="Marcar como pago?"
        description={
          payDialog.target && (
            <>
              A OS <strong>{formatNumero(payDialog.target.numero)}</strong> de{' '}
              <strong>{payDialog.target.cliente}</strong>, no valor de{' '}
              <strong>{formatBRL(payDialog.target.valorTotal)}</strong>, será marcada como paga e
              sairá das contas a receber.
            </>
          )
        }
        confirmLabel="Marcar como pago"
        pendingLabel="Salvando..."
        pending={pay.isPending}
        onConfirm={() => payDialog.target && pay.mutate(payDialog.target.id)}
        onClose={payDialog.hide}
        onExited={() => pay.reset()}
      />
    </>
  )
}

export default ContasReceberPage
