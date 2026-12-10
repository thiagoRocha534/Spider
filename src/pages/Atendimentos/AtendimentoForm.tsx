import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Tooltip from '@mui/material/Tooltip'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded'
import NotesOutlinedIcon from '@mui/icons-material/NotesOutlined'
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import ConfirmDialog from '../../components/ConfirmDialog/ConfirmDialog'
import FormSection from '../../components/FormSection/FormSection'
import MoneyField from '../../components/MoneyField/MoneyField'
import CustomerSection from '../../components/ServiceForm/CustomerSection'
import FormPage from '../../components/ServiceForm/FormPage'
import ItemsSection from '../../components/ServiceForm/ItemsSection'
import SummaryCard from '../../components/ServiceForm/SummaryCard'
import {
  originalItemsOf,
  productsTotal,
  rowFromProduto,
} from '../../components/ServiceForm/formValues'
import type { CustomerField, ItemRow } from '../../components/ServiceForm/formValues'
import { useProductsInfo } from '../../components/ServiceForm/useProductsInfo'
import { documentFromAtendimento } from '../../components/ServiceDocument/serviceDocument'
import { PaymentStatusBadge } from '../../components/StatusBadge/StatusBadge'
import { formatNumero } from '../../constants/labels'
import { usePermissions } from '../../hooks/usePermissions'
import { usePrintDocument } from '../../hooks/usePrintDocument'
import { useServerErrors } from '../../hooks/useServerErrors'
import {
  atendimentoKeys,
  createAtendimento,
  deleteAtendimento,
  updateAtendimento,
} from '../../services/atendimentos'
import type { Atendimento, AtendimentoInput } from '../../services/atendimentos'
import { contasReceberKeys } from '../../services/contasReceber'
import type { Orcamento } from '../../services/orcamentos'
import type { Produto } from '../../services/produtos'
import { invalidateProdutosStock } from '../../services/produtos'
import type { StatusPagamento } from '../../services/types'
import { notifyError } from '../../utils/errors'
import { formatCents } from '../../utils/money'
import {
  hasErrors,
  initialAtendimentoValues,
  toAtendimentoPayload,
  validateAtendimento,
} from './atendimentoFormValues'
import type { AtendimentoFormErrors, AtendimentoFormValues } from './atendimentoFormValues'

/** Campos do DTO que o formulário mostra; `campos` do backend fora daqui vão no alerta geral. */
const KNOWN_FIELDS = new Set([
  'cliente',
  'cpf',
  'endereco',
  'telefone',
  'veiculo',
  'cor',
  'placa',
  'observacao',
  'statusPagamento',
  'dataServico',
  'desconto',
  'valorServico',
  'descricaoServico',
])

type AtendimentoFormProps = {
  /** OS a editar. Sem ela, cadastra uma nova. */
  atendimento?: Atendimento
  /** Orçamento de origem ("Gerar OS"): preenche o cadastro. */
  orcamento?: Orcamento
  /** Avisos de estoque da última gravação. */
  avisos: string[]
  onSaved: (saved: Atendimento, created: boolean) => void
}

/**
 * Formulário de atendimento / ordem de serviço: cliente, veículo, produtos
 * (com aviso de estoque), serviço, desconto e status de pagamento.
 * Cadastra (POST /atendimentos) ou edita (PUT /atendimentos/{id}).
 */
function AtendimentoForm({ atendimento, orcamento, avisos, onSaved }: AtendimentoFormProps) {
  const isEdit = atendimento !== undefined
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [values, setValues] = useState(() => initialAtendimentoValues(atendimento, orcamento))
  /** Payload do que está gravado: diferente dele = alterações não salvas. */
  const [savedPayload] = useState(() => JSON.stringify(toAtendimentoPayload(values)))
  const [originals] = useState(() => originalItemsOf(atendimento?.itens ?? []))
  const [submitted, setSubmitted] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const server = useServerErrors()
  const { print, pendingKey } = usePrintDocument()
  const { can } = usePermissions()
  // Sem permissão o campo fica travado no valor gravado: editar e quitar a OS
  // continuam livres, desde que o desconto não mude.
  const descontoBloqueado = !can('APLICAR_DESCONTO')

  const produtos = useProductsInfo(values.itens.map((row) => row.produtoId))
  const produtosTotal = productsTotal(values.itens, produtos)
  const totals = {
    produtos: produtosTotal.cents,
    servico: Number(values.valorServico || 0),
    desconto: Number(values.desconto || 0),
    total: 0,
    pending: produtosTotal.pending,
  }
  totals.total = totals.produtos + totals.servico - totals.desconto

  const clientErrors = validateAtendimento(values, totals)
  // Erros do front só depois da primeira tentativa de salvar; os do backend, sempre.
  const shown: AtendimentoFormErrors = submitted ? clientErrors : { customer: {}, itens: {} }
  const fieldError = (name: Exclude<keyof AtendimentoFormErrors, 'customer' | 'itens'>) =>
    server.fields[name] ?? shown[name]
  const customerErrors = { ...shown.customer }
  for (const field of Object.keys(values.customer)) {
    if (server.fields[field]) customerErrors[field as CustomerField] = server.fields[field]
  }
  const unknownServerErrors = Object.entries(server.fields).filter(([f]) => !KNOWN_FIELDS.has(f))

  const dirty = JSON.stringify(toAtendimentoPayload(values)) !== savedPayload

  const save = useMutation({
    mutationFn: (body: AtendimentoInput) =>
      atendimento ? updateAtendimento(atendimento.id, body) : createAtendimento(body),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['atendimentos', 'list'] })
      void queryClient.invalidateQueries({ queryKey: contasReceberKeys.all })
      invalidateProdutosStock(queryClient)
      queryClient.setQueryData(atendimentoKeys.detail(saved.id), saved)

      toast.success(
        isEdit
          ? `OS ${formatNumero(saved.numero)} atualizada.`
          : `OS ${formatNumero(saved.numero)} criada.`,
      )
      for (const aviso of saved.avisos ?? []) toast.warning(aviso, { duration: 10_000 })
      onSaved(saved, !isEdit)
    },
    onError: (error) => {
      server.capture(error)
      notifyError(error, 'Erro inesperado ao salvar a OS, tente novamente.')
    },
  })

  const remove = useMutation({
    mutationFn: () => deleteAtendimento(atendimento!.id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['atendimentos', 'list'] })
      void queryClient.invalidateQueries({ queryKey: contasReceberKeys.all })
      invalidateProdutosStock(queryClient)
      toast.success('OS excluída. O estoque dos produtos foi devolvido.')
      navigate('/atendimentos', { replace: true })
    },
    onError: (error) => notifyError(error, 'Erro inesperado ao excluir a OS, tente novamente.'),
  })

  function setField<K extends Exclude<keyof AtendimentoFormValues, 'customer' | 'itens'>>(
    field: K,
    value: AtendimentoFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }))
    server.clearField(field)
  }

  function setCustomerField(field: CustomerField, value: string) {
    setValues((current) => ({ ...current, customer: { ...current.customer, [field]: value } }))
    server.clearField(field)
  }

  function fillAddress(cep: string, endereco: string) {
    setValues((current) =>
      current.customer.cep === cep
        ? { ...current, customer: { ...current.customer, endereco } }
        : current,
    )
    server.clearField('endereco')
  }

  function setRows(update: (rows: ItemRow[]) => ItemRow[]) {
    setValues((current) => ({ ...current, itens: update(current.itens) }))
    server.clearField('itens')
  }

  function makeRow(produto: Produto) {
    return rowFromProduto(produto, originals.get(produto.id))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (hasErrors(clientErrors)) {
      toast.error('Revise os campos destacados antes de salvar.')
      return
    }
    save.mutate(toAtendimentoPayload(values))
  }

  const disabled = save.isPending || remove.isPending
  const limit = totals.produtos + totals.servico
  const generalMessages = [
    shown.general,
    server.message,
    ...unknownServerErrors.map(([campo, mensagem]) => `${campo}: ${mensagem}`),
  ].filter(Boolean)

  const title = isEdit
    ? `Ordem de serviço ${formatNumero(atendimento.numero)}`
    : 'Nova ordem de serviço'
  const subtitle = isEdit
    ? `${atendimento.cliente} · ${atendimento.placa}`
    : orcamento
      ? `Preenchida a partir do orçamento ${formatNumero(orcamento.numero)}. Confira e salve para gerar a OS.`
      : 'Preencha o cliente, o veículo e o que foi feito. O estoque é baixado ao salvar.'

  return (
    <>
      <FormPage
        backTo="/atendimentos"
        backLabel="Atendimentos"
        title={title}
        subtitle={subtitle}
        onSubmit={handleSubmit}
        headerActions={
          isEdit && (
            <>
              <Tooltip title={dirty ? 'Salve as alterações para imprimir a OS atualizada' : ''}>
                <span>
                  <Button
                    variant="outlined"
                    startIcon={<PrintOutlinedIcon />}
                    onClick={() =>
                      void print(atendimento.id, async () => documentFromAtendimento(atendimento))
                    }
                    loading={pendingKey === atendimento.id}
                    loadingPosition="start"
                    disabled={dirty || disabled}
                  >
                    Imprimir OS
                  </Button>
                </span>
              </Tooltip>
              <Button
                variant="outlined"
                color="error"
                startIcon={<DeleteOutlineRoundedIcon />}
                onClick={() => setConfirmDelete(true)}
                disabled={disabled}
                sx={{ borderColor: 'divider' }}
              >
                Excluir
              </Button>
            </>
          )
        }
        aside={
          <SummaryCard
            title={isEdit ? `Resumo da OS ${formatNumero(atendimento.numero)}` : 'Resumo da OS'}
            badge={<PaymentStatusBadge status={values.statusPagamento} />}
            lines={[
              {
                label: `Produtos (${values.itens.length} ${values.itens.length === 1 ? 'item' : 'itens'})`,
                value: totals.pending ? 'calculando...' : formatCents(totals.produtos),
              },
              { label: 'Serviço (mão de obra)', value: formatCents(totals.servico) },
              { label: 'Desconto', value: `- ${formatCents(totals.desconto)}` },
            ]}
            total={totals.pending ? '...' : formatCents(Math.max(0, totals.total))}
            note={
              isEdit
                ? 'Itens já lançados mantêm o preço da data do lançamento; itens novos entram com o preço atual.'
                : 'Cada produto entra com o preço à vista atual. O valor final é calculado pela API ao salvar.'
            }
          >
            {avisos.length > 0 && (
              <Alert severity="warning" role="status">
                <span className="mb-1 block font-semibold">Avisos de estoque</span>
                <ul className="flex list-disc flex-col gap-1 pl-4">
                  {avisos.map((aviso) => (
                    <li key={aviso}>{aviso}</li>
                  ))}
                </ul>
              </Alert>
            )}
          </SummaryCard>
        }
        footer={
          <>
            <Button
              variant="outlined"
              size="large"
              onClick={() => navigate('/atendimentos')}
              disabled={disabled}
            >
              {isEdit && !dirty ? 'Voltar' : 'Cancelar'}
            </Button>
            <Button
              type="submit"
              variant="contained"
              size="large"
              loading={save.isPending}
              loadingPosition="start"
              disabled={remove.isPending || (isEdit && !dirty)}
            >
              {save.isPending ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Salvar OS'}
            </Button>
          </>
        }
      >
        <CustomerSection
          values={values.customer}
          errors={customerErrors}
          onFieldChange={setCustomerField}
          onAddressFound={fillAddress}
          disabled={disabled}
          autoFocus={!isEdit && !orcamento}
        />

        <FormSection
          title="Ordem de serviço"
          description="Data do serviço e situação do pagamento."
          icon={<ReceiptLongOutlinedIcon fontSize="small" />}
        >
          <TextField
            label="Data do serviço"
            type="date"
            value={values.dataServico}
            onChange={(event) => setField('dataServico', event.target.value)}
            error={!!fieldError('dataServico')}
            helperText={fieldError('dataServico')}
            required
            disabled={disabled}
            slotProps={{ inputLabel: { shrink: true } }}
            className="sm:col-span-3"
          />

          <div className="flex flex-col gap-1 sm:col-span-3">
            <span id="status-pagamento-label" className="text-[13px] text-content-muted">
              Status de pagamento *
            </span>
            <ToggleButtonGroup
              value={values.statusPagamento}
              exclusive
              onChange={(_event, status: StatusPagamento | null) =>
                status && setField('statusPagamento', status)
              }
              disabled={disabled}
              aria-labelledby="status-pagamento-label"
              fullWidth
              size="small"
            >
              <ToggleButton value="A_RECEBER" sx={{ textTransform: 'none', fontWeight: 600 }}>
                A receber
              </ToggleButton>
              <ToggleButton value="PAGO" sx={{ textTransform: 'none', fontWeight: 600 }}>
                Pago
              </ToggleButton>
            </ToggleButtonGroup>
            {values.statusPagamento === 'A_RECEBER' && (
              <span className="text-xs text-content-subtle">Aparece em Contas a receber.</span>
            )}
          </div>
        </FormSection>

        <ItemsSection
          rows={values.itens}
          setRows={setRows}
          produtos={produtos}
          errors={shown.itens}
          deductsStock
          makeRow={makeRow}
          disabled={disabled}
        />

        <FormSection
          title="Serviço e desconto"
          description="O que foi feito, o valor da mão de obra e o desconto."
          icon={<BuildOutlinedIcon fontSize="small" />}
        >
          <TextField
            label="Descrição do serviço"
            value={values.descricaoServico}
            onChange={(event) => setField('descricaoServico', event.target.value)}
            error={!!fieldError('descricaoServico')}
            helperText={fieldError('descricaoServico')}
            placeholder="Instalação da central multimídia e da câmera de ré"
            multiline
            minRows={2}
            disabled={disabled}
            className="sm:col-span-6"
          />

          <MoneyField
            label="Valor do serviço (mão de obra)"
            cents={values.valorServico}
            onChange={(cents) => setField('valorServico', cents)}
            error={fieldError('valorServico')}
            helperText="Deixe vazio se não houver mão de obra."
            disabled={disabled}
            className="sm:col-span-3"
          />

          <MoneyField
            label="Desconto"
            cents={values.desconto}
            onChange={(cents) => setField('desconto', cents)}
            error={fieldError('desconto')}
            helperText={
              descontoBloqueado
                ? 'Sem permissão para dar desconto. Fale com o master.'
                : limit > 0
                  ? `Até ${formatCents(limit)}.`
                  : undefined
            }
            disabled={disabled || descontoBloqueado}
            className="sm:col-span-3"
          />
        </FormSection>

        <FormSection
          title="Observações"
          description="Anotações sobre o cliente, o veículo ou o serviço."
          icon={<NotesOutlinedIcon fontSize="small" />}
        >
          <TextField
            label="Observação"
            value={values.observacao}
            onChange={(event) => setField('observacao', event.target.value)}
            error={!!fieldError('observacao')}
            helperText={fieldError('observacao')}
            placeholder="Veículo com risco no para-choque dianteiro..."
            multiline
            minRows={3}
            disabled={disabled}
            className="sm:col-span-6"
          />
        </FormSection>

        {generalMessages.length > 0 && (
          <Alert severity="error" role="alert">
            {generalMessages.map((message) => (
              <span key={message} className="block">
                {message}
              </span>
            ))}
          </Alert>
        )}
      </FormPage>

      {isEdit && (
        <ConfirmDialog
          open={confirmDelete}
          title="Excluir OS?"
          description={
            <>
              A OS <strong>{formatNumero(atendimento.numero)}</strong> de{' '}
              <strong>{atendimento.cliente}</strong> será excluída e o estoque dos produtos,
              devolvido. Essa ação não pode ser desfeita.
            </>
          }
          confirmLabel="Excluir"
          pendingLabel="Excluindo..."
          pending={remove.isPending}
          onConfirm={() => remove.mutate()}
          onClose={() => setConfirmDelete(false)}
        />
      )}
    </>
  )
}

export default AtendimentoForm
