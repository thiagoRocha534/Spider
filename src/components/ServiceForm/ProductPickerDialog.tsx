import { useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import Dialog from '@mui/material/Dialog'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Skeleton from '@mui/material/Skeleton'
import useMediaQuery from '@mui/material/useMediaQuery'
import type { Theme } from '@mui/material/styles'
import AddRoundedIcon from '@mui/icons-material/AddRounded'
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded'
import { listProdutos, produtoKeys } from '../../services/produtos'
import type { Produto } from '../../services/produtos'
import { errorMessage } from '../../utils/errors'
import { formatBRL } from '../../utils/money'
import EmptyState from '../EmptyState/EmptyState'
import SearchField from '../SearchField/SearchField'
import { StockBadge } from '../StatusBadge/StatusBadge'

const PICKER_PAGE_SIZE = 8

type ProductPickerDialogProps = {
  open: boolean
  onClose: () => void
  onSelect: (produto: Produto) => void
  /** Quantidade de cada produto já na lista, por id: aparece como "No pedido: N". */
  selected: Map<number, number>
}

/**
 * Seletor de produtos: lista paginada no servidor, com busca por código,
 * descrição, fornecedor ou marca. Cada clique adiciona o produto (ou soma 1 se
 * ele já estiver na lista) e a janela continua aberta para escolher outros.
 */
function ProductPickerDialog({ open, onClose, onSelect, selected }: ProductPickerDialogProps) {
  const fullScreen = useMediaQuery((theme: Theme) => theme.breakpoints.down('sm'), {
    noSsr: true,
  })
  const [busca, setBusca] = useState('')
  const [page, setPage] = useState(0)

  const query = useQuery({
    queryKey: produtoKeys.picker(busca, page),
    queryFn: ({ signal }) =>
      listProdutos({ busca: busca || undefined, page, size: PICKER_PAGE_SIZE }, signal),
    enabled: open,
    placeholderData: keepPreviousData,
    staleTime: 0,
  })

  function handleSearch(value: string) {
    setBusca(value)
    setPage(0)
  }

  const rows = query.data?.content ?? []
  const totalPages = query.data?.totalPages ?? 0

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      maxWidth="md"
      fullWidth
      aria-labelledby="product-picker-title"
    >
      <div className="flex max-h-[85dvh] min-h-0 flex-col sm:max-h-[80vh]">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 pt-5 pb-4">
          <div className="flex flex-col gap-1">
            <h2 id="product-picker-title" className="text-lg font-semibold tracking-tight">
              Adicionar produto
            </h2>
            <p className="text-sm text-content-muted">
              Clique num produto para incluir. Pode escolher vários.
            </p>
          </div>
          <IconButton
            onClick={onClose}
            aria-label="Fechar"
            sx={{ color: 'text.secondary', mr: -1 }}
          >
            <CloseRoundedIcon />
          </IconButton>
        </div>

        <div className="border-b border-line px-5 py-3">
          <SearchField
            value={busca}
            onSearch={handleSearch}
            placeholder="Buscar por nome, código, fornecedor ou marca"
            ariaLabel="Buscar produtos"
            loading={query.isFetching}
            autoFocus
          />
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto" aria-busy={query.isFetching}>
          {query.isPending ? (
            <ul className="divide-y divide-line" aria-label="Carregando produtos">
              {Array.from({ length: 5 }, (_, index) => (
                <li key={index} className="flex items-center gap-3 px-5 py-3.5">
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Skeleton width="50%" height={20} />
                    <Skeleton width="30%" />
                  </div>
                  <Skeleton variant="rounded" width={90} height={24} />
                </li>
              ))}
            </ul>
          ) : query.isError ? (
            <EmptyState
              tone="error"
              icon={<SearchOffRoundedIcon />}
              title="Não foi possível carregar os produtos"
              description={errorMessage(query.error, 'Tente novamente em instantes.')}
              action={
                <Button variant="outlined" onClick={() => void query.refetch()}>
                  Tentar novamente
                </Button>
              }
            />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<SearchOffRoundedIcon />}
              title={busca ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}
              description={
                busca
                  ? 'Tente outro termo de busca.'
                  : 'Cadastre produtos na tela de Produtos para usá-los aqui.'
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((produto) => {
                const inOrder = selected.get(produto.id)
                return (
                  <li key={produto.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(produto)}
                      className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-[#f7f9fd] focus-visible:bg-[#f7f9fd]"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <span className="truncate font-semibold">
                          {produto.descricao || produto.codigo}
                        </span>
                        <span className="truncate text-[13px] text-content-muted">
                          <span className="font-mono">{produto.codigo}</span>
                          {produto.marca && ` · ${produto.marca}`}
                        </span>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span className="text-sm font-semibold tabular-nums">
                          {formatBRL(produto.valorAVista)}
                        </span>
                        <StockBadge quantidade={produto.quantidadeAtual} />
                      </div>
                      <span
                        className={`ml-1 flex h-8 shrink-0 items-center justify-center rounded-full px-2.5 text-xs font-semibold ${inOrder ? 'bg-light-red text-spider-red' : 'text-content-subtle'}`}
                      >
                        {inOrder ? `No pedido: ${inOrder}` : <AddRoundedIcon fontSize="small" />}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-surface-subtle px-5 py-3">
          {totalPages > 1 ? (
            <div className="flex items-center gap-2">
              <IconButton
                aria-label="Página anterior"
                disabled={page === 0}
                onClick={() => setPage((current) => current - 1)}
                size="small"
                sx={{ border: 1, borderColor: 'divider' }}
              >
                <ChevronLeftRoundedIcon fontSize="small" />
              </IconButton>
              <span className="text-[13px] text-content-muted tabular-nums">
                {page + 1} de {totalPages}
              </span>
              <IconButton
                aria-label="Próxima página"
                disabled={page + 1 >= totalPages}
                onClick={() => setPage((current) => current + 1)}
                size="small"
                sx={{ border: 1, borderColor: 'divider' }}
              >
                <ChevronRightRoundedIcon fontSize="small" />
              </IconButton>
            </div>
          ) : (
            <span />
          )}
          <Button variant="contained" onClick={onClose}>
            Concluir
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export default ProductPickerDialog
