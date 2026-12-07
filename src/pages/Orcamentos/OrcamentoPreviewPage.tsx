import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded'
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import ServiceDocumentPreview from '../../components/ServiceDocument/ServiceDocumentPreview'
import { documentFromOrcamento } from '../../components/ServiceDocument/serviceDocument'
import { useProductsInfo } from '../../components/ServiceForm/useProductsInfo'
import { formatNumero } from '../../constants/labels'
import { usePrintDocument } from '../../hooks/usePrintDocument'
import { deleteOrcamento, getOrcamento, orcamentoKeys } from '../../services/orcamentos'
import type { Orcamento } from '../../services/orcamentos'
import type { Produto } from '../../services/produtos'
import { errorMessage, notifyError } from '../../utils/errors'
import { formatDate } from '../../utils/formatDate'
import { stockOf } from '../../utils/stock'

/** Itens do orçamento sem estoque suficiente hoje, para avisar antes de gerar a OS. */
function stockWarnings(orcamento: Orcamento, produtos: Map<number, Produto>) {
  const warnings: string[] = []
  for (const item of orcamento.itens) {
    const produto = produtos.get(item.produtoId)
    if (!produto) continue
    const disponivel = stockOf(produto.quantidadeAtual)
    const nome = item.descricaoProduto || item.codigo || `Produto ${item.produtoId}`
    if (disponivel === 0) warnings.push(`${nome}: em falta no estoque.`)
    else if (item.quantidade > disponivel) {
      warnings.push(`${nome}: orçado ${item.quantidade}, só ${disponivel} em estoque.`)
    }
  }
  return warnings
}

/**
 * Pré-visualização do orçamento (o mesmo layout do PDF), aberta ao clicar na
 * linha da listagem. Daqui dá para imprimir, editar, excluir ou gerar a OS:
 * "Gerar ordem de serviço" abre o cadastro de OS já preenchido com estes dados.
 */
function OrcamentoPreviewPage() {
  const params = useParams()
  const id = Number(params.id)
  const valid = Number.isInteger(id) && id > 0
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { print, pendingKey } = usePrintDocument()

  const query = useQuery({
    queryKey: orcamentoKeys.detail(id),
    queryFn: ({ signal }) => getOrcamento(id, signal),
    enabled: valid,
    staleTime: 0,
  })

  const produtos = useProductsInfo(query.data?.itens.map((item) => item.produtoId) ?? [])

  const remove = useMutation({
    mutationFn: () => deleteOrcamento(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orcamentos', 'list'] })
      toast.success('Orçamento excluído.')
      navigate('/orcamentos', { replace: true })
    },
    onError: (error) =>
      notifyError(error, 'Erro inesperado ao excluir o orçamento, tente novamente.'),
  })

  if (!valid) return <Navigate to="/orcamentos" replace />

  const back = (
    <Link
      to="/orcamentos"
      className="inline-flex w-fit items-center gap-1 text-sm font-medium text-content-muted transition-colors hover:text-content"
    >
      <ArrowBackRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
      Orçamentos
    </Link>
  )

  if (query.isError && !query.data) {
    return (
      <>
        {back}
        <Alert
          severity="error"
          role="alert"
          action={
            <Button color="inherit" size="small" onClick={() => void query.refetch()}>
              Tentar novamente
            </Button>
          }
        >
          {errorMessage(query.error, 'Não foi possível carregar o orçamento.')}
        </Alert>
      </>
    )
  }

  if (!query.data) {
    return (
      <div
        className="flex items-center justify-center py-24"
        role="status"
        aria-label="Carregando orçamento"
      >
        <CircularProgress />
      </div>
    )
  }

  const orcamento = query.data
  const doc = documentFromOrcamento(orcamento)
  const warnings = stockWarnings(orcamento, produtos)

  return (
    <>
      <header className="flex flex-col gap-3">
        {back}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
              Orçamento {formatNumero(orcamento.numero)}
            </h1>
            <p className="text-sm text-content-muted">
              {orcamento.cliente} · {orcamento.placa} · {formatDate(orcamento.dataOrcamento)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outlined"
              startIcon={<DeleteOutlineRoundedIcon />}
              color="error"
              onClick={() => setConfirmDelete(true)}
              sx={{ borderColor: 'divider' }}
            >
              Excluir
            </Button>
            <Button
              variant="outlined"
              startIcon={<EditOutlinedIcon />}
              onClick={() => navigate(`/orcamentos/${orcamento.id}/editar`)}
            >
              Editar
            </Button>
            <Button
              variant="outlined"
              startIcon={<PrintOutlinedIcon />}
              onClick={() => void print(orcamento.id, async () => doc)}
              loading={pendingKey === orcamento.id}
              loadingPosition="start"
            >
              Imprimir
            </Button>
            <Button
              variant="contained"
              startIcon={<AssignmentTurnedInOutlinedIcon />}
              onClick={() => navigate(`/atendimentos/novo?orcamento=${orcamento.id}`)}
            >
              Gerar ordem de serviço
            </Button>
          </div>
        </div>
      </header>

      {warnings.length > 0 && (
        <Alert severity="warning" role="status">
          <span className="mb-1 block font-semibold">Estoque atual</span>
          <ul className="flex list-disc flex-col gap-0.5 pl-4">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
          <span className="mt-1 block text-xs">
            A OS pode ser gerada assim mesmo; o estoque do produto é zerado.
          </span>
        </Alert>
      )}

      <div className="mx-auto w-full max-w-205">
        <ServiceDocumentPreview doc={doc} />
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Excluir orçamento?"
        description={
          <>
            O orçamento <strong>{formatNumero(orcamento.numero)}</strong> de{' '}
            <strong>{orcamento.cliente}</strong> será excluído. Essa ação não pode ser desfeita.
          </>
        }
        confirmLabel="Excluir"
        pendingLabel="Excluindo..."
        pending={remove.isPending}
        onConfirm={() => remove.mutate()}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  )
}

export default OrcamentoPreviewPage
