import type { GridColDef } from '@mui/x-data-grid'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import ActionIcon from '../../components/ActionIcon/ActionIcon'
import PlateChip from '../../components/PlateChip/PlateChip'
import { PaymentStatusBadge } from '../../components/StatusBadge/StatusBadge'
import { formatNumero } from '../../constants/labels'
import type { Atendimento } from '../../services/atendimentos'
import { formatDate } from '../../utils/formatDate'
import { maskPhone } from '../../utils/masks'
import { formatBRL } from '../../utils/money'

type ColumnActions = {
  onOpen: (row: Atendimento) => void
  onPrint: (row: Atendimento) => void
  onDelete: (row: Atendimento) => void
  /** Id da OS gerando PDF agora (spinner no botão). */
  printingId: number | null
}

export function atendimentoColumns({
  onOpen,
  onPrint,
  onDelete,
  printingId,
}: ColumnActions): GridColDef<Atendimento>[] {
  return [
    {
      field: 'numero',
      headerName: 'Nº',
      width: 76,
      valueFormatter: (value: number) => formatNumero(value),
      cellClassName: 'cell-muted',
    },
    {
      field: 'dataServico',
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
      // Telefone embaixo do nome: agrupa o contato e libera uma coluna.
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
      field: 'statusPagamento',
      headerName: 'Pagamento',
      width: 124,
      renderCell: ({ row }) => <PaymentStatusBadge status={row.statusPagamento} />,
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
            label="Imprimir OS"
            icon={<PrintOutlinedIcon fontSize="small" />}
            onClick={() => onPrint(row)}
            loading={printingId === row.id}
          />
          <ActionIcon
            label="Editar OS"
            icon={<EditOutlinedIcon fontSize="small" />}
            onClick={() => onOpen(row)}
          />
          <ActionIcon
            label="Excluir OS"
            icon={<DeleteOutlineRoundedIcon fontSize="small" />}
            tone="danger"
            onClick={() => onDelete(row)}
          />
        </div>
      ),
    },
  ]
}
