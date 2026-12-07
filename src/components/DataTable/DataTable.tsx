import type { ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Skeleton from '@mui/material/Skeleton'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded'
import { DataGrid } from '@mui/x-data-grid'
import type { GridColDef } from '@mui/x-data-grid'
import { ptBR } from '@mui/x-data-grid/locales'
import EmptyState from '../EmptyState/EmptyState'
import { GRID_HEIGHT, HEADER_HEIGHT, PAGE_SIZE, ROW_HEIGHT, gridSx } from './gridStyles'

type Row = { id: number }

type DataTableProps<T extends Row> = {
  ariaLabel: string
  rows: T[]
  columns: GridColDef<T>[]
  totalElements: number
  totalPages: number
  /** Página atual, começando em 0. */
  page: number
  onPageChange: (page: number) => void
  /** Primeira carga: ainda não há nenhuma linha para mostrar. */
  isPending: boolean
  /** Qualquer carga em andamento, inclusive troca de página ou filtro. */
  isFetching: boolean
  /** Mensagem da falha ao carregar; null = sem erro. */
  error: string | null
  onRetry: () => void
  onRowClick?: (row: T) => void
  /** Lista vazia sem erro. */
  emptyState: ReactNode
  /** Versão mobile de uma linha: as colunas do grid não cabem numa tela estreita. */
  renderCard: (row: T) => ReactNode
  /** Filtros, no topo do card. */
  toolbar?: ReactNode
  /** Texto do total, ao lado dos filtros (ex.: "12 atendimentos"). */
  countLabel?: (total: number) => string
}

/**
 * Listagem paginada no servidor, dentro de um card com os filtros no topo.
 * Desktop (md+): DataGrid. Mobile: lista de cards com a mesma paginação.
 *
 * Altura fixa de uma página cheia, para a tela não pular quando os dados chegam.
 * A ordem vem do backend, então as colunas não são ordenáveis.
 */
function DataTable<T extends Row>({
  ariaLabel,
  rows,
  columns,
  totalElements,
  totalPages,
  page,
  onPageChange,
  isPending,
  isFetching,
  error,
  onRetry,
  onRowClick,
  emptyState,
  renderCard,
  toolbar,
  countLabel,
}: DataTableProps<T>) {
  const isMobile = useMediaQuery((theme: Theme) => theme.breakpoints.down('md'), { noSsr: true })

  const errorState = error && (
    <EmptyState
      tone="error"
      icon={<ErrorOutlineRoundedIcon />}
      title="Não foi possível carregar"
      description={error}
      action={
        <Button variant="outlined" onClick={onRetry}>
          Tentar novamente
        </Button>
      }
    />
  )
  const overlay = errorState || emptyState

  return (
    <div className="flex flex-col gap-4">
      {/* Erro com linhas antigas na tela (ex.: falhou ao trocar de página). */}
      {error && rows.length > 0 && (
        <Alert
          severity="error"
          role="alert"
          action={
            <Button color="inherit" size="small" onClick={onRetry}>
              Tentar novamente
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      <section
        aria-label={ariaLabel}
        aria-busy={isFetching}
        className="overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_1px_2px_rgba(20,23,26,0.04)]"
      >
        {(toolbar || countLabel) && (
          <div className="flex flex-col gap-3 p-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {toolbar}
            </div>
            {countLabel && !isPending && !error && (
              <span
                className="shrink-0 text-[13px] text-content-muted tabular-nums"
                aria-live="polite"
              >
                {countLabel(totalElements)}
              </span>
            )}
          </div>
        )}

        {isMobile ? (
          <div className="border-t border-line">
            <MobileList
              rows={rows}
              isPending={isPending}
              overlay={overlay}
              renderCard={renderCard}
              page={page}
              totalPages={totalPages}
              totalElements={totalElements}
              onPageChange={onPageChange}
            />
          </div>
        ) : (
          <DataGrid
            rows={rows}
            columns={columns.map((column) => ({ sortable: false, ...column }))}
            rowCount={totalElements}
            loading={isFetching}
            paginationMode="server"
            paginationModel={{ page, pageSize: PAGE_SIZE }}
            onPaginationModelChange={(model) => onPageChange(model.page)}
            pageSizeOptions={[PAGE_SIZE]}
            rowHeight={ROW_HEIGHT}
            columnHeaderHeight={HEADER_HEIGHT}
            slots={{ noRowsOverlay: () => overlay, noResultsOverlay: () => overlay }}
            slotProps={{ loadingOverlay: { variant: 'skeleton', noRowsVariant: 'skeleton' } }}
            onRowClick={onRowClick ? ({ row }) => onRowClick(row) : undefined}
            disableRowSelectionOnClick
            disableColumnMenu
            disableColumnResize
            localeText={ptBR.components.MuiDataGrid.defaultProps.localeText}
            sx={{
              ...gridSx,
              height: GRID_HEIGHT,
              '& .MuiDataGrid-row': {
                cursor: onRowClick ? 'pointer' : 'default',
                transition: 'background-color .15s',
              },
            }}
          />
        )}
      </section>
    </div>
  )
}

type MobileListProps<T extends Row> = {
  rows: T[]
  isPending: boolean
  overlay: ReactNode
  renderCard: (row: T) => ReactNode
  page: number
  totalPages: number
  totalElements: number
  onPageChange: (page: number) => void
}

function MobileList<T extends Row>({
  rows,
  isPending,
  overlay,
  renderCard,
  page,
  totalPages,
  totalElements,
  onPageChange,
}: MobileListProps<T>) {
  if (isPending) {
    return (
      <ul aria-busy="true" aria-label="Carregando" className="divide-y divide-line">
        {Array.from({ length: 4 }, (_, index) => (
          <li key={index} className="flex flex-col gap-2 px-4 py-4">
            <Skeleton width="55%" height={22} />
            <Skeleton width="80%" />
            <Skeleton width="40%" />
          </li>
        ))}
      </ul>
    )
  }

  if (rows.length === 0) return <>{overlay}</>

  return (
    <>
      <ul className="divide-y divide-line">
        {rows.map((row) => (
          <li key={row.id} className="relative">
            {renderCard(row)}
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <nav
          aria-label="Paginação"
          className="flex items-center justify-between gap-3 border-t border-line px-4 py-3"
        >
          <span className="text-[13px] text-content-muted tabular-nums">
            Página {page + 1} de {totalPages} · {totalElements} registros
          </span>
          <div className="flex gap-1.5">
            <IconButton
              aria-label="Página anterior"
              disabled={page === 0}
              onClick={() => onPageChange(page - 1)}
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <ChevronLeftRoundedIcon fontSize="small" />
            </IconButton>
            <IconButton
              aria-label="Próxima página"
              disabled={page + 1 >= totalPages}
              onClick={() => onPageChange(page + 1)}
              sx={{ border: 1, borderColor: 'divider' }}
            >
              <ChevronRightRoundedIcon fontSize="small" />
            </IconButton>
          </div>
        </nav>
      )}
    </>
  )
}

export default DataTable
