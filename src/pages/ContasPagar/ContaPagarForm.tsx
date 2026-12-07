import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import FormSection from '../../components/FormSection/FormSection'
import MoneyField from '../../components/MoneyField/MoneyField'
import { ContaStatusBadge } from '../../components/StatusBadge/StatusBadge'
import { FORMAS_PAGAMENTO, FORMA_PAGAMENTO_LABEL } from '../../constants/labels'
import { useServerErrors } from '../../hooks/useServerErrors'
import {
  computeStatusContaPagar,
  contasPagarKeys,
  createContaPagar,
  updateContaPagar,
} from '../../services/contasPagar'
import type { ContaPagar, ContaPagarInput } from '../../services/contasPagar'
import type { FormaPagamento } from '../../services/types'
import { notifyError } from '../../utils/errors'
import { toCents } from '../../utils/money'
import { today } from '../../utils/today'

type Values = {
  titulo: string
  notaProduto: string
  formaPagamento: FormaPagamento | ''
  /** Centavos, em texto. */
  valorFatura: string
  dataVencimento: string
  descricao: string
  dataPagamento: string
  valorPago: string
}

type Field = keyof Values
type Errors = Partial<Record<Field, string>>

function initialValues(conta?: ContaPagar): Values {
  return {
    titulo: conta?.titulo ?? '',
    notaProduto: conta?.notaProduto ?? '',
    formaPagamento: conta?.formaPagamento ?? '',
    valorFatura: conta ? String(toCents(conta.valorFatura)) : '',
    dataVencimento: conta?.dataVencimento ?? '',
    descricao: conta?.descricao ?? '',
    dataPagamento: conta?.dataPagamento ?? '',
    valorPago: conta?.valorPago ? String(toCents(conta.valorPago)) : '',
  }
}

/** Mesmas regras do backend, checadas antes de enviar. */
function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.titulo.trim()) errors.titulo = 'Informe o título da conta.'
  if (!values.notaProduto.trim()) errors.notaProduto = 'Informe a nota do produto.'
  if (!values.formaPagamento) errors.formaPagamento = 'Escolha a forma de pagamento.'
  if (!Number(values.valorFatura)) errors.valorFatura = 'Informe o valor da fatura.'
  if (!values.dataVencimento) errors.dataVencimento = 'Informe o vencimento.'

  const pago = Number(values.valorPago || 0)
  if (values.dataPagamento && pago <= 0) {
    errors.valorPago = 'Informe o valor pago (a data de pagamento foi preenchida).'
  }
  if (pago > 0 && !values.dataPagamento) {
    errors.dataPagamento = 'Informe a data em que foi pago.'
  }
  if (pago > Number(values.valorFatura || 0)) {
    errors.valorPago = 'O valor pago não pode passar do valor da fatura.'
  }
  return errors
}

function toPayload(values: Values): ContaPagarInput {
  const valorPago = Number(values.valorPago || 0) / 100
  return {
    titulo: values.titulo.trim(),
    notaProduto: values.notaProduto.trim(),
    formaPagamento: values.formaPagamento as FormaPagamento,
    valorFatura: Number(values.valorFatura || 0) / 100,
    dataVencimento: values.dataVencimento,
    descricao: values.descricao.trim() || null,
    dataPagamento: values.dataPagamento || null,
    valorPago: valorPago > 0 ? valorPago : null,
  }
}

type ContaPagarFormProps = {
  /** Conta a editar. Sem ela, cadastra uma nova. */
  conta?: ContaPagar
  onClose: () => void
}

/**
 * Formulário de conta a pagar. Para pagar, preencha a data e o valor pago; o
 * status (Pago, Pendente, Vencido) é calculado pelo backend e mostrado aqui
 * enquanto se preenche.
 */
function ContaPagarForm({ conta, onClose }: ContaPagarFormProps) {
  const isEdit = conta !== undefined
  const queryClient = useQueryClient()
  const [values, setValues] = useState(() => initialValues(conta))
  const [submitted, setSubmitted] = useState(false)
  const server = useServerErrors()

  const clientErrors = validate(values)
  const errors: Errors = { ...(submitted ? clientErrors : {}), ...server.fields }

  const status = values.dataVencimento
    ? computeStatusContaPagar(
        {
          valorFatura: Number(values.valorFatura || 0) / 100,
          dataVencimento: values.dataVencimento,
          dataPagamento: values.dataPagamento || null,
          valorPago: values.valorPago ? Number(values.valorPago) / 100 : null,
        },
        today(),
      )
    : null

  const save = useMutation({
    mutationFn: (body: ContaPagarInput) =>
      conta ? updateContaPagar(conta.id, body) : createContaPagar(body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: contasPagarKeys.all })
      toast.success(isEdit ? 'Conta atualizada.' : 'Conta cadastrada.')
      onClose()
    },
    onError: (error) => {
      server.capture(error)
      notifyError(error, 'Erro inesperado ao salvar a conta, tente novamente.')
    },
  })

  function setField<K extends Field>(field: K, value: Values[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    server.clearField(field)
  }

  function fillFullPayment() {
    setValues((current) => ({
      ...current,
      dataPagamento: current.dataPagamento || today(),
      valorPago: current.valorFatura,
    }))
    server.clearField('dataPagamento')
    server.clearField('valorPago')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(clientErrors).length > 0) return
    save.mutate(toPayload(values))
  }

  const disabled = save.isPending

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
        <div className="flex flex-col gap-5">
          <FormSection
            title="Conta"
            description="O que é, de qual nota e quando vence."
            icon={<ReceiptLongOutlinedIcon fontSize="small" />}
          >
            <TextField
              label="Título da conta"
              value={values.titulo}
              onChange={(event) => setField('titulo', event.target.value)}
              error={!!errors.titulo}
              helperText={errors.titulo}
              placeholder="Fornecedor Exemplo"
              autoFocus={!isEdit}
              required
              disabled={disabled}
              className="sm:col-span-6"
            />
            <TextField
              label="Nota do produto"
              value={values.notaProduto}
              onChange={(event) => setField('notaProduto', event.target.value)}
              error={!!errors.notaProduto}
              helperText={errors.notaProduto}
              placeholder="NF-0001"
              required
              disabled={disabled}
              className="sm:col-span-3"
            />
            <MoneyField
              label="Valor da fatura"
              cents={values.valorFatura}
              onChange={(cents) => setField('valorFatura', cents)}
              error={errors.valorFatura}
              required
              disabled={disabled}
              className="sm:col-span-3"
            />
            <div className="flex flex-col gap-1 sm:col-span-6">
              <span id="forma-pagamento-label" className="text-[13px] text-content-muted">
                Forma de pagamento *
              </span>
              <ToggleButtonGroup
                value={values.formaPagamento}
                exclusive
                onChange={(_event, forma: FormaPagamento | null) =>
                  forma && setField('formaPagamento', forma)
                }
                disabled={disabled}
                aria-labelledby="forma-pagamento-label"
                fullWidth
                size="small"
              >
                {FORMAS_PAGAMENTO.map((forma) => (
                  <ToggleButton
                    key={forma}
                    value={forma}
                    sx={{ textTransform: 'none', fontWeight: 600 }}
                  >
                    {FORMA_PAGAMENTO_LABEL[forma]}
                  </ToggleButton>
                ))}
              </ToggleButtonGroup>
              {errors.formaPagamento && (
                <span role="alert" className="text-xs text-danger">
                  {errors.formaPagamento}
                </span>
              )}
            </div>
            <TextField
              label="Data de vencimento"
              type="date"
              value={values.dataVencimento}
              onChange={(event) => setField('dataVencimento', event.target.value)}
              error={!!errors.dataVencimento}
              helperText={errors.dataVencimento}
              required
              disabled={disabled}
              slotProps={{ inputLabel: { shrink: true } }}
              className="sm:col-span-3"
            />
            <TextField
              label="Descrição"
              value={values.descricao}
              onChange={(event) => setField('descricao', event.target.value)}
              error={!!errors.descricao}
              helperText={errors.descricao}
              placeholder="Compra de caixas de som"
              multiline
              minRows={2}
              disabled={disabled}
              className="sm:col-span-6"
            />
          </FormSection>

          <FormSection
            title="Pagamento"
            description="Preencha quando a conta for paga."
            icon={<PaymentsOutlinedIcon fontSize="small" />}
          >
            <TextField
              label="Data de pagamento"
              type="date"
              value={values.dataPagamento}
              onChange={(event) => setField('dataPagamento', event.target.value)}
              error={!!errors.dataPagamento}
              helperText={errors.dataPagamento}
              disabled={disabled}
              slotProps={{ inputLabel: { shrink: true } }}
              className="sm:col-span-3"
            />
            <MoneyField
              label="Valor pago"
              cents={values.valorPago}
              onChange={(cents) => setField('valorPago', cents)}
              error={errors.valorPago}
              disabled={disabled}
              className="sm:col-span-3"
            />
            <div className="flex flex-wrap items-center justify-between gap-3 sm:col-span-6">
              <Button
                variant="text"
                onClick={fillFullPayment}
                disabled={disabled || !values.valorFatura}
              >
                Pagar valor total{values.dataPagamento ? '' : ' hoje'}
              </Button>
              {status && (
                <span className="flex items-center gap-2 text-sm text-content-muted">
                  Status: <ContaStatusBadge status={status} />
                </span>
              )}
            </div>
          </FormSection>

          {server.message && (
            <Alert severity="error" role="alert">
              {server.message}
            </Alert>
          )}
        </div>
      </div>

      <div className="flex flex-col-reverse gap-3 border-t border-line bg-surface-subtle px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
        <Button variant="outlined" size="large" onClick={onClose} disabled={disabled}>
          Cancelar
        </Button>
        <Button
          type="submit"
          variant="contained"
          size="large"
          loading={disabled}
          loadingPosition="start"
        >
          {disabled ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Cadastrar conta'}
        </Button>
      </div>
    </form>
  )
}

export default ContaPagarForm
