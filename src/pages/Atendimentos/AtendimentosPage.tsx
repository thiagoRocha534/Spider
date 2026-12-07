import { useAtom } from 'jotai'
import { useNavigate } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Button from '@mui/material/Button'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import ActionIcon from '../../components/ActionIcon/ActionIcon'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import DataTable from '../../components/DataTable/DataTable'
import MobileCard from '../../components/DataTable/MobileCard'
import { PAGE_SIZE } from '../../components/DataTable/gridStyles'
import EmptyState from '../../components/EmptyState/EmptyState'
import FilterSelect from '../../components/FilterSelect/FilterSelect'
import PageHeader from '../../components/PageHeader/PageHeader'
import PlateChip from '../../components/PlateChip/PlateChip'
import SearchField from '../../components/SearchField/SearchField'
import { documentFromAtendimento } from '../../components/ServiceDocument/serviceDocument'
import { PaymentStatusBadge } from '../../components/StatusBadge/StatusBadge'
import { formatNumero } from '../../constants/labels'
import { useDialogTarget } from '../../hooks/useDialogTarget'
import { usePrintDocument } from '../../hooks/usePrintDocument'
import { atendimentoKeys, deleteAtendimento, listAtendimentos } from '../../services/atendimentos'
import type { Atendimento } from '../../services/atendimentos'
import { contasReceberKeys } from '../../services/contasReceber'
import { invalidateProdutosStock } from '../../services/produtos'
import type { StatusPagamento } from '../../services/types'
import { atendimentosFiltersAtom } from '../../store'
import type { AtendimentosFilters } from '../../store'
import { errorMessage, notifyError } from '../../utils/errors'
import { formatDate } from '../../utils/formatDate'
import { normalizePlate } from '../../utils/masks'
import { formatBRL } from '../../utils/money'
import { atendimentoColumns } from './columns'

const STATUS_OPTIONS: { value: StatusPagamento | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'A_RECEBER', label: 'A receber' },
  { value: 'PAGO', label: 'Pago' },
]

/**
 * Atendimentos (ordens de serviço): GET /atendimentos, sempre do mais recente
 * para o mais antigo. Clicar numa OS abre a edição.
 */
function AtendimentosPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useAtom(atendimentosFiltersAtom)
  const deleteDialog = useDialogTarget<Atendimento>()
  const { print, pendingKey } = usePrintDocument()

  /** Filtro novo volta para a primeira página: a página 3 do filtro anterior pode nem existir. */
  function applyFilter(patch: Partial<Omit<AtendimentosFilters, 'page'>>) {
    setFilters((current) => ({ ...current, ...patch, page: 0 }))
  }

  const hasFilters = filters.busca !== '' || filters.placa !== '' || filters.status !== ''
  const params = {
    busca: filters.busca,
    placa: filters.placa,
    status: filters.status,
    page: filters.page,
    size: PAGE_SIZE,
  }

  const query = useQuery({
    queryKey: atendimentoKeys.list(params),
    queryFn: ({ signal }) => listAtendimentos(params, signal),
    // Mantém a página atual na tela enquanto a próxima carrega, sem piscar vazio.
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteAtendimento(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['atendimentos', 'list'] })
      void queryClient.invalidateQueries({ queryKey: contasReceberKeys.all })
      invalidateProdutosStock(queryClient)
      toast.success('OS excluída. O estoque dos produtos foi devolvido.')
      deleteDialog.hide()
    },
    onError: (error) => notifyError(error, 'Erro inesperado ao excluir a OS, tente novamente.'),
  })

  const open = (row: Atendimento) => navigate(`/atendimentos/${row.id}`)
  const printRow = (row: Atendimento) =>
    void print(row.id, async () => documentFromAtendimento(row))

  const clearFilters = () => applyFilter({ busca: '', placa: '', status: '' })

  return (
    <>
      <PageHeader
        title="Atendimentos"
        description="Ordens de serviço da oficina, das mais recentes para as mais antigas. Clique em uma para abrir."
        actions={
          <Button
            variant="contained"
            size="large"
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate('/atendimentos/novo')}
          >
            Nova OS
          </Button>
        }
      />

      <DataTable
        ariaLabel="Lista de atendimentos"
        rows={query.data?.content ?? []}
        columns={atendimentoColumns({
          onOpen: open,
          onPrint: printRow,
          onDelete: deleteDialog.show,
          printingId: typeof pendingKey === 'number' ? pendingKey : null,
        })}
        totalElements={query.data?.totalElements ?? 0}
        totalPages={query.data?.totalPages ?? 0}
        page={filters.page}
        onPageChange={(page) => setFilters((current) => ({ ...current, page }))}
        isPending={query.isPending}
        isFetching={query.isFetching}
        error={
          query.isError ? errorMessage(query.error, 'Erro ao carregar os atendimentos.') : null
        }
        onRetry={() => void query.refetch()}
        onRowClick={open}
        countLabel={(total) => `${total} ${total === 1 ? 'atendimento' : 'atendimentos'}`}
        toolbar={
          <>
            <SearchField
              value={filters.busca}
              onSearch={(busca) => applyFilter({ busca })}
              placeholder="Buscar por cliente, CPF, veículo ou serviço"
              ariaLabel="Buscar atendimentos"
              loading={query.isFetching && filters.busca !== ''}
              className="w-full sm:max-w-90"
            />
            <SearchField
              value={filters.placa}
              onSearch={(placa) => applyFilter({ placa })}
              normalize={normalizePlate}
              placeholder="Placa"
              ariaLabel="Filtrar por placa"
              className="w-full sm:w-40"
            />
            <FilterSelect
              label="Pagamento"
              value={filters.status}
              options={STATUS_OPTIONS}
              onChange={(status) => applyFilter({ status })}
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
              title="Nenhuma OS encontrada"
              description="Tente outro termo ou limpe os filtros para ver todas."
              action={
                <Button variant="outlined" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<AssignmentOutlinedIcon />}
              title="Nenhuma OS ainda"
              description="Cadastre a primeira ordem de serviço para ela aparecer aqui."
              action={
                <Button variant="outlined" onClick={() => navigate('/atendimentos/novo')}>
                  Nova OS
                </Button>
              }
            />
          )
        }
        renderCard={(row) => (
          <MobileCard
            onClick={() => open(row)}
            actions={
              <>
                <ActionIcon
                  label="Imprimir OS"
                  icon={<PrintOutlinedIcon fontSize="small" />}
                  onClick={() => printRow(row)}
                  loading={pendingKey === row.id}
                />
                <ActionIcon
                  label="Excluir OS"
                  icon={<DeleteOutlineRoundedIcon fontSize="small" />}
                  tone="danger"
                  onClick={() => deleteDialog.show(row)}
                />
              </>
            }
          >
            <span className="truncate font-semibold">{row.cliente || '—'}</span>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <PlateChip plate={row.placa} />
              <span className="truncate text-content-muted">
                {row.veiculo}
                {row.cor && ` · ${row.cor}`}
              </span>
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
        open={deleteDialog.open}
        title="Excluir OS?"
        description={
          deleteDialog.target && (
            <>
              A OS <strong>{formatNumero(deleteDialog.target.numero)}</strong> de{' '}
              <strong>{deleteDialog.target.cliente}</strong> ({deleteDialog.target.placa}) será
              excluída e o estoque dos produtos, devolvido. Essa ação não pode ser desfeita.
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

export default AtendimentosPage
