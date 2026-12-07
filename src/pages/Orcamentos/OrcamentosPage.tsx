import { useAtom } from 'jotai'
import { useNavigate } from 'react-router'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Button from '@mui/material/Button'
import type { GridColDef } from '@mui/x-data-grid'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import ActionIcon from '../../components/ActionIcon/ActionIcon'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import DataTable from '../../components/DataTable/DataTable'
import MobileCard from '../../components/DataTable/MobileCard'
import { PAGE_SIZE } from '../../components/DataTable/gridStyles'
import DateRangeFields from '../../components/DateRangeFields/DateRangeFields'
import EmptyState from '../../components/EmptyState/EmptyState'
import PageHeader from '../../components/PageHeader/PageHeader'
import PlateChip from '../../components/PlateChip/PlateChip'
import SearchField from '../../components/SearchField/SearchField'
import { documentFromOrcamento } from '../../components/ServiceDocument/serviceDocument'
import { formatNumero } from '../../constants/labels'
import { useDialogTarget } from '../../hooks/useDialogTarget'
import { usePrintDocument } from '../../hooks/usePrintDocument'
import { deleteOrcamento, listOrcamentos, orcamentoKeys } from '../../services/orcamentos'
import type { Orcamento } from '../../services/orcamentos'
import { orcamentosFiltersAtom } from '../../store'
import type { OrcamentosFilters } from '../../store'
import { errorMessage, notifyError } from '../../utils/errors'
import { formatDate } from '../../utils/formatDate'
import { maskPhone, normalizePlate } from '../../utils/masks'
import { formatBRL } from '../../utils/money'

type ColumnActions = {
  onGenerateOs: (row: Orcamento) => void
  onPrint: (row: Orcamento) => void
  onDelete: (row: Orcamento) => void
  printingId: number | null
}

function orcamentoColumns({
  onGenerateOs,
  onPrint,
  onDelete,
  printingId,
}: ColumnActions): GridColDef<Orcamento>[] {
  return [
    {
      field: 'numero',
      headerName: 'Nº',
      width: 76,
      valueFormatter: (value: number) => formatNumero(value),
      cellClassName: 'cell-muted',
    },
    {
      field: 'dataOrcamento',
      headerName: 'Data',
      width: 108,
      valueFormatter: (value: string | null) => (value ? formatDate(value) : '—'),
      cellClassName: 'cell-muted',
    },
    {
      field: 'cliente',
      headerName: 'Cliente',
      flex: 1.3,
      minWidth: 180,
      renderCell: ({ row }) => (
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <span className="truncate font-semibold">{row.cliente || '—'}</span>
          {row.telefone && (
            <span className="text-[12.5px] text-content-muted tabular-nums">
              {maskPhone(row.telefone)}
            </span>
          )}
        </div>
      ),
    },
    {
      field: 'veiculo',
      headerName: 'Veículo',
      flex: 1,
      minWidth: 140,
      renderCell: ({ row }) => (
        <div className="flex min-w-0 flex-col justify-center gap-0.5 leading-tight">
          <span className="truncate">{row.veiculo || '—'}</span>
          {row.cor && <span className="text-[12.5px] text-content-muted">{row.cor}</span>}
        </div>
      ),
    },
    {
      field: 'placa',
      headerName: 'Placa',
      width: 112,
      renderCell: ({ value }) => <PlateChip plate={value} />,
    },
    {
      field: 'valorTotal',
      headerName: 'Total',
      width: 120,
      align: 'right',
      headerAlign: 'right',
      cellClassName: 'cell-strong',
      valueFormatter: (value: number) => formatBRL(value),
    },
    {
      field: 'actions',
      headerName: 'Ações',
      renderHeader: () => <span className="sr-only">Ações</span>,
      width: 120,
      align: 'right',
      renderCell: ({ row }) => (
        <div className="row-actions flex h-full items-center justify-end gap-0.5">
          <ActionIcon
            label="Gerar ordem de serviço"
            icon={<AssignmentTurnedInOutlinedIcon fontSize="small" />}
            onClick={() => onGenerateOs(row)}
          />
          <ActionIcon
            label="Imprimir orçamento"
            icon={<PrintOutlinedIcon fontSize="small" />}
            onClick={() => onPrint(row)}
            loading={printingId === row.id}
          />
          <ActionIcon
            label="Excluir orçamento"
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
 * Orçamentos: GET /orcamentos. Clicar numa linha abre a pré-visualização,
 * de onde o orçamento vira OS.
 */
function OrcamentosPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [filters, setFilters] = useAtom(orcamentosFiltersAtom)
  const deleteDialog = useDialogTarget<Orcamento>()
  const { print, pendingKey } = usePrintDocument()

  function applyFilter(patch: Partial<Omit<OrcamentosFilters, 'page'>>) {
    setFilters((current) => ({ ...current, ...patch, page: 0 }))
  }

  const hasFilters =
    filters.busca !== '' || filters.placa !== '' || filters.de !== '' || filters.ate !== ''
  const params = { ...filters, size: PAGE_SIZE }

  const query = useQuery({
    queryKey: orcamentoKeys.list(params),
    queryFn: ({ signal }) => listOrcamentos(params, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  const remove = useMutation({
    mutationFn: (id: number) => deleteOrcamento(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orcamentos', 'list'] })
      toast.success('Orçamento excluído.')
      deleteDialog.hide()
    },
    onError: (error) =>
      notifyError(error, 'Erro inesperado ao excluir o orçamento, tente novamente.'),
  })

  const open = (row: Orcamento) => navigate(`/orcamentos/${row.id}`)
  const generateOs = (row: Orcamento) => navigate(`/atendimentos/novo?orcamento=${row.id}`)
  const printRow = (row: Orcamento) => void print(row.id, async () => documentFromOrcamento(row))
  const clearFilters = () => applyFilter({ busca: '', placa: '', de: '', ate: '' })

  return (
    <>
      <PageHeader
        title="Orçamentos"
        description="Clique em um orçamento para ver a pré-visualização e gerar a ordem de serviço."
        actions={
          <Button
            variant="contained"
            size="large"
            startIcon={<AddRoundedIcon />}
            onClick={() => navigate('/orcamentos/novo')}
          >
            Novo orçamento
          </Button>
        }
      />

      <DataTable
        ariaLabel="Lista de orçamentos"
        rows={query.data?.content ?? []}
        columns={orcamentoColumns({
          onGenerateOs: generateOs,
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
        error={query.isError ? errorMessage(query.error, 'Erro ao carregar os orçamentos.') : null}
        onRetry={() => void query.refetch()}
        onRowClick={open}
        countLabel={(total) => `${total} ${total === 1 ? 'orçamento' : 'orçamentos'}`}
        toolbar={
          <>
            <SearchField
              value={filters.busca}
              onSearch={(busca) => applyFilter({ busca })}
              placeholder="Buscar por cliente, CPF, veículo ou placa"
              ariaLabel="Buscar orçamentos"
              loading={query.isFetching && filters.busca !== ''}
              className="w-full sm:max-w-80"
            />
            <SearchField
              value={filters.placa}
              onSearch={(placa) => applyFilter({ placa })}
              normalize={normalizePlate}
              placeholder="Placa"
              ariaLabel="Filtrar por placa"
              className="w-full sm:w-36"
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
              title="Nenhum orçamento encontrado"
              description="Tente outro termo ou limpe os filtros para ver todos."
              action={
                <Button variant="outlined" onClick={clearFilters}>
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<DescriptionOutlinedIcon />}
              title="Nenhum orçamento ainda"
              description="Crie o primeiro orçamento para ele aparecer aqui."
              action={
                <Button variant="outlined" onClick={() => navigate('/orcamentos/novo')}>
                  Novo orçamento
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
                  label="Gerar ordem de serviço"
                  icon={<AssignmentTurnedInOutlinedIcon fontSize="small" />}
                  onClick={() => generateOs(row)}
                />
                <ActionIcon
                  label="Excluir orçamento"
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
              <span className="truncate text-content-muted">{row.veiculo}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-content-muted tabular-nums">
              <span>
                {formatNumero(row.numero)} · {formatDate(row.dataOrcamento)}
              </span>
              <strong className="text-deep-black">{formatBRL(row.valorTotal)}</strong>
            </div>
          </MobileCard>
        )}
      />

      <ConfirmDialog
        open={deleteDialog.open}
        title="Excluir orçamento?"
        description={
          deleteDialog.target && (
            <>
              O orçamento <strong>{formatNumero(deleteDialog.target.numero)}</strong> de{' '}
              <strong>{deleteDialog.target.cliente}</strong> será excluído. Essa ação não pode ser
              desfeita.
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

export default OrcamentosPage
