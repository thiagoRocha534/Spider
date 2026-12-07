import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import AddShoppingCartRoundedIcon from '@mui/icons-material/AddShoppingCartRounded'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined'
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded'
import { produtoKeys } from '../../services/produtos'
import type { Produto } from '../../services/produtos'
import { onlyDigits } from '../../utils/masks'
import { formatCents } from '../../utils/money'
import { stockOf, stockSituation } from '../../utils/stock'
import ActionIcon from '../ActionIcon/ActionIcon'
import FormSection from '../FormSection/FormSection'
import { productsTotal, rowAvailableStock, rowQuantity, rowUnitCents } from './formValues'
import type { ItemErrors, ItemRow } from './formValues'
import ProductPickerDialog from './ProductPickerDialog'

type ItemsSectionProps = {
  rows: ItemRow[]
  setRows: (update: (rows: ItemRow[]) => ItemRow[]) => void
  /** Preço e estoque atuais, por id do produto. */
  produtos: Map<number, Produto>
  errors: ItemErrors
  /** OS baixa o estoque ao salvar; orçamento só avisa. */
  deductsStock: boolean
  /** Linha de um produto escolhido (a OS em edição reaproveita preço e reserva gravados). */
  makeRow: (produto: Produto) => ItemRow
  disabled: boolean
}

type StockNoteProps = {
  row: ItemRow
  produto: Produto | undefined
  deductsStock: boolean
}

/** Linha de estoque embaixo do produto: avisa falta e quantidade acima do disponível. */
function StockNote({ row, produto, deductsStock }: StockNoteProps) {
  const disponivel = rowAvailableStock(row, produto)
  if (disponivel === null) {
    return <span className="text-xs text-content-subtle">Consultando estoque...</span>
  }

  const plural = disponivel === 1 ? 'disponível' : 'disponíveis'
  const warning = (text: string, tone: 'red' | 'amber') => (
    <span
      className={`flex items-center gap-1 text-xs font-medium ${tone === 'red' ? 'text-red-700' : 'text-amber-700'}`}
    >
      <WarningAmberRoundedIcon sx={{ fontSize: 14 }} aria-hidden="true" />
      {text}
    </span>
  )

  switch (stockSituation(rowQuantity(row), disponivel)) {
    case 'falta':
      return warning(
        deductsStock
          ? 'Em falta no estoque. A OS pode ser salva assim mesmo.'
          : 'Em falta no estoque.',
        'red',
      )
    case 'insuficiente':
      return deductsStock
        ? warning(`Estoque insuficiente: ${disponivel} ${plural}. O estoque será zerado.`, 'red')
        : warning(`Só ${disponivel} em estoque.`, 'amber')
    case 'esgota':
      if (deductsStock) return warning(`Esta OS usa todo o estoque (${disponivel}).`, 'amber')
      break
  }
  return (
    <span className="text-xs text-content-muted tabular-nums">
      {disponivel} {plural}
    </span>
  )
}

/**
 * Produtos da OS/orçamento. "Adicionar produto" abre o seletor paginado; cada
 * linha tem a quantidade, o preço unitário (preço à vista do produto) e o
 * subtotal. Produto repetido soma na linha existente: o backend não aceita o
 * mesmo produto duas vezes.
 */
function ItemsSection({
  rows,
  setRows,
  produtos,
  errors,
  deductsStock,
  makeRow,
  disabled,
}: ItemsSectionProps) {
  const queryClient = useQueryClient()
  const [pickerOpen, setPickerOpen] = useState(false)

  const total = productsTotal(rows, produtos)
  const selected = new Map(rows.map((row) => [row.produtoId, rowQuantity(row)]))

  function handleSelect(produto: Produto) {
    // O seletor já trouxe preço e estoque: o detalhe não precisa ir à API.
    queryClient.setQueryData(produtoKeys.detail(produto.id), produto)

    const existing = rows.find((row) => row.produtoId === produto.id)
    const reserved = existing?.quantidadeReservada ?? 0
    if (stockOf(produto.quantidadeAtual) + reserved === 0) {
      toast.warning(`${produto.descricao || produto.codigo} está em falta no estoque.`)
    }

    setRows((current) => {
      const found = current.find((row) => row.produtoId === produto.id)
      if (!found) return [...current, makeRow(produto)]
      return current.map((row) =>
        row.key === found.key ? { ...row, quantidade: String(rowQuantity(row) + 1) } : row,
      )
    })
  }

  function setQuantity(key: string, value: string) {
    const quantidade = onlyDigits(value).slice(0, 5)
    setRows((current) => current.map((row) => (row.key === key ? { ...row, quantidade } : row)))
  }

  function removeRow(key: string) {
    setRows((current) => current.filter((row) => row.key !== key))
  }

  return (
    <FormSection
      title="Produtos"
      description={
        deductsStock
          ? 'Itens usados no serviço. O estoque é baixado ao salvar a OS.'
          : 'Itens orçados. O orçamento não mexe no estoque.'
      }
      icon={<ShoppingCartOutlinedIcon fontSize="small" />}
    >
      <div className="flex flex-col gap-3 sm:col-span-6">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center gap-1 rounded-xl border-2 border-dashed border-line-strong px-4 py-6 text-center">
            <span className="text-sm font-medium">Nenhum produto adicionado</span>
            <span className="text-xs text-content-subtle">
              Use o botão abaixo para escolher na lista de produtos.
            </span>
          </div>
        ) : (
          <>
            <div className="hidden grid-cols-12 gap-3 px-1 text-xs font-semibold tracking-wide text-content-muted uppercase sm:grid">
              <span className="col-span-5">Produto</span>
              <span className="col-span-2">Quant.</span>
              <span className="col-span-2 text-right">Preço unit.</span>
              <span className="col-span-2 text-right">Subtotal</span>
            </div>

            <ul className="flex flex-col gap-3">
              {rows.map((row, index) => {
                const produto = produtos.get(row.produtoId)
                const unit = rowUnitCents(row, produto)
                const error = errors[row.key]
                return (
                  <li
                    key={row.key}
                    className="grid grid-cols-12 items-start gap-3 rounded-xl border border-line p-3 sm:items-center sm:rounded-none sm:border-0 sm:border-b sm:px-1 sm:pt-0 sm:pb-3 sm:last:border-b-0"
                  >
                    <div className="col-span-10 flex min-w-0 flex-col gap-0.5 sm:col-span-5">
                      <span className="truncate text-sm font-semibold">{row.descricao}</span>
                      <span className="truncate font-mono text-xs text-content-muted">
                        {row.codigo}
                      </span>
                      <StockNote row={row} produto={produto} deductsStock={deductsStock} />
                    </div>

                    <div className="col-span-2 justify-self-end sm:order-last sm:col-span-1">
                      <ActionIcon
                        label={`Remover ${row.descricao}`}
                        icon={<DeleteOutlineRoundedIcon fontSize="small" />}
                        tone="danger"
                        onClick={() => removeRow(row.key)}
                        disabled={disabled}
                      />
                    </div>

                    <TextField
                      label="Quant."
                      value={row.quantidade}
                      onChange={(event) => setQuantity(row.key, event.target.value)}
                      error={!!error}
                      helperText={error}
                      size="small"
                      disabled={disabled}
                      slotProps={{
                        htmlInput: {
                          inputMode: 'numeric',
                          'aria-label': `Quantidade do item ${index + 1}`,
                        },
                      }}
                      className="col-span-4 sm:col-span-2"
                    />

                    <span className="col-span-4 self-center text-right text-sm text-content-muted tabular-nums sm:col-span-2">
                      <span className="text-xs sm:hidden">Unit. </span>
                      {unit === null ? '...' : formatCents(unit)}
                    </span>

                    <span className="col-span-4 self-center text-right text-sm font-semibold text-deep-black tabular-nums sm:col-span-2">
                      {unit === null ? '...' : formatCents(unit * rowQuantity(row))}
                    </span>
                  </li>
                )
              })}
            </ul>
          </>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="outlined"
            startIcon={<AddShoppingCartRoundedIcon />}
            onClick={() => setPickerOpen(true)}
            disabled={disabled}
            sx={{ alignSelf: { xs: 'stretch', sm: 'auto' } }}
          >
            Adicionar produto
          </Button>
          {rows.length > 0 && (
            <span className="text-sm text-content-muted">
              Total em produtos:{' '}
              <strong className="text-deep-black tabular-nums">
                {total.pending ? 'calculando...' : formatCents(total.cents)}
              </strong>
            </span>
          )}
        </div>
      </div>

      <ProductPickerDialog
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={handleSelect}
        selected={selected}
      />
    </FormSection>
  )
}

export default ItemsSection
