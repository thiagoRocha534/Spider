import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import BuildOutlinedIcon from '@mui/icons-material/BuildOutlined'
import NotesOutlinedIcon from '@mui/icons-material/NotesOutlined'
import NumbersOutlinedIcon from '@mui/icons-material/NumbersOutlined'
import FormSection from '../../components/FormSection/FormSection'
import MoneyField from '../../components/MoneyField/MoneyField'
import CustomerSection from '../../components/ServiceForm/CustomerSection'
import FormPage from '../../components/ServiceForm/FormPage'
import ItemsSection from '../../components/ServiceForm/ItemsSection'
import SummaryCard from '../../components/ServiceForm/SummaryCard'
import { productsTotal, rowFromProduto } from '../../components/ServiceForm/formValues'
import type { CustomerField, ItemRow } from '../../components/ServiceForm/formValues'
import { useProductsInfo } from '../../components/ServiceForm/useProductsInfo'
import { formatNumero } from '../../constants/labels'
import { useServerErrors } from '../../hooks/useServerErrors'
import { createOrcamento, orcamentoKeys, updateOrcamento } from '../../services/orcamentos'
import type { Orcamento, OrcamentoInput } from '../../services/orcamentos'
import type { Produto } from '../../services/produtos'
import { notifyError } from '../../utils/errors'
import { formatCents } from '../../utils/money'
import {
  hasOrcamentoErrors,
  initialOrcamentoValues,
  toOrcamentoPayload,
  validateOrcamento,
} from './orcamentoFormValues'
import type { OrcamentoFormErrors, OrcamentoFormValues } from './orcamentoFormValues'

const KNOWN_FIELDS = new Set([
  'cliente',
  'cpf',
  'endereco',
  'telefone',
  'veiculo',
  'cor',
  'placa',
  'observacao',
  'dataOrcamento',
  'descricaoServico',
  'valorServico',
])

type OrcamentoFormProps = {
  /** Orçamento a editar. Sem ele, cadastra um novo. */
  orcamento?: Orcamento
}

/**
 * Formulário de orçamento: dados da ordem, cliente, veículo, produtos (só
 * avisa estoque, não baixa), serviço prestado e observações gerais.
 * Depois de salvar, abre a pré-visualização do orçamento.
 */
function OrcamentoForm({ orcamento }: OrcamentoFormProps) {
  const isEdit = orcamento !== undefined
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const [values, setValues] = useState(() => initialOrcamentoValues(orcamento))
  const [savedPayload] = useState(() => JSON.stringify(toOrcamentoPayload(values)))
  const [submitted, setSubmitted] = useState(false)
  const server = useServerErrors()

  const produtos = useProductsInfo(values.itens.map((row) => row.produtoId))
  const produtosTotal = productsTotal(values.itens, produtos)
  const servicoCents = Number(values.valorServico || 0)

  const clientErrors = validateOrcamento(values)
  const shown: OrcamentoFormErrors = submitted ? clientErrors : { customer: {}, itens: {} }
  const fieldError = (name: Exclude<keyof OrcamentoFormErrors, 'customer' | 'itens'>) =>
    server.fields[name] ?? shown[name]
  const customerErrors = { ...shown.customer }
  for (const field of Object.keys(values.customer)) {
    if (server.fields[field]) customerErrors[field as CustomerField] = server.fields[field]
  }
  const generalMessages = [
    shown.general,
    server.message,
    ...Object.entries(server.fields)
      .filter(([field]) => !KNOWN_FIELDS.has(field))
      .map(([campo, mensagem]) => `${campo}: ${mensagem}`),
  ].filter(Boolean)

  const dirty = JSON.stringify(toOrcamentoPayload(values)) !== savedPayload
  const backTo = isEdit ? `/orcamentos/${orcamento.id}` : '/orcamentos'

  const save = useMutation({
    mutationFn: (body: OrcamentoInput) =>
      orcamento ? updateOrcamento(orcamento.id, body) : createOrcamento(body),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['orcamentos', 'list'] })
      queryClient.setQueryData(orcamentoKeys.detail(saved.id), saved)
      toast.success(
        isEdit
          ? `Orçamento ${formatNumero(saved.numero)} atualizado.`
          : `Orçamento ${formatNumero(saved.numero)} criado.`,
      )
      navigate(`/orcamentos/${saved.id}`, { replace: true })
    },
    onError: (error) => {
      server.capture(error)
      notifyError(error, 'Erro inesperado ao salvar o orçamento, tente novamente.')
    },
  })

  function setField<K extends Exclude<keyof OrcamentoFormValues, 'customer' | 'itens'>>(
    field: K,
    value: OrcamentoFormValues[K],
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (hasOrcamentoErrors(clientErrors)) {
      toast.error('Revise os campos destacados antes de salvar.')
      return
    }
    save.mutate(toOrcamentoPayload(values))
  }

  const disabled = save.isPending
  const totalCents = produtosTotal.cents + servicoCents

  return (
    <FormPage
      backTo={backTo}
      backLabel={isEdit ? `Orçamento ${formatNumero(orcamento.numero)}` : 'Orçamentos'}
      title={isEdit ? `Editar orçamento ${formatNumero(orcamento.numero)}` : 'Novo orçamento'}
      subtitle={
        isEdit
          ? `${orcamento.cliente} · ${orcamento.placa}`
          : 'Monte o orçamento para o cliente. Ele não mexe no estoque e pode virar uma OS depois.'
      }
      onSubmit={handleSubmit}
      aside={
        <SummaryCard
          title="Resumo do orçamento"
          lines={[
            {
              label: `Produtos (${values.itens.length} ${values.itens.length === 1 ? 'item' : 'itens'})`,
              value: produtosTotal.pending ? 'calculando...' : formatCents(produtosTotal.cents),
            },
            { label: 'Serviço', value: formatCents(servicoCents) },
          ]}
          total={produtosTotal.pending ? '...' : formatCents(totalCents)}
          note="Os produtos entram com o preço à vista atual. Ao salvar, o orçamento é recalculado com esses preços."
        />
      }
      footer={
        <>
          <Button
            variant="outlined"
            size="large"
            onClick={() => navigate(backTo)}
            disabled={disabled}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="contained"
            size="large"
            loading={save.isPending}
            loadingPosition="start"
            disabled={isEdit && !dirty}
          >
            {save.isPending ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Salvar orçamento'}
          </Button>
        </>
      }
    >
      <FormSection
        title="Dados da ordem"
        description="Número e data do orçamento."
        icon={<NumbersOutlinedIcon fontSize="small" />}
      >
        <TextField
          label="Número"
          value={isEdit ? formatNumero(orcamento.numero) : 'Gerado ao salvar'}
          disabled
          slotProps={{ inputLabel: { shrink: true } }}
          className="sm:col-span-3"
        />
        <TextField
          label="Data do orçamento"
          type="date"
          value={values.dataOrcamento}
          onChange={(event) => setField('dataOrcamento', event.target.value)}
          error={!!fieldError('dataOrcamento')}
          helperText={fieldError('dataOrcamento')}
          required
          disabled={disabled}
          slotProps={{ inputLabel: { shrink: true } }}
          className="sm:col-span-3"
        />
      </FormSection>

      <CustomerSection
        values={values.customer}
        errors={customerErrors}
        onFieldChange={setCustomerField}
        onAddressFound={fillAddress}
        disabled={disabled}
        autoFocus={!isEdit}
      />

      <ItemsSection
        rows={values.itens}
        setRows={setRows}
        produtos={produtos}
        errors={shown.itens}
        deductsStock={false}
        makeRow={(produto: Produto) => rowFromProduto(produto)}
        disabled={disabled}
      />

      <FormSection
        title="Serviço prestado"
        description="O que será feito e o valor da mão de obra."
        icon={<BuildOutlinedIcon fontSize="small" />}
      >
        <TextField
          label="Descrição do serviço"
          value={values.descricaoServico}
          onChange={(event) => setField('descricaoServico', event.target.value)}
          error={!!fieldError('descricaoServico')}
          helperText={fieldError('descricaoServico')}
          placeholder="Instalação de som completo com módulo e subwoofer"
          multiline
          minRows={3}
          disabled={disabled}
          className="sm:col-span-6"
        />
        <MoneyField
          label="Valor do serviço"
          cents={values.valorServico}
          onChange={(cents) => setField('valorServico', cents)}
          error={fieldError('valorServico')}
          helperText="Deixe vazio se não houver mão de obra."
          disabled={disabled}
          className="sm:col-span-3"
        />
      </FormSection>

      <FormSection
        title="Observações gerais"
        description="Campo livre, não obrigatório."
        icon={<NotesOutlinedIcon fontSize="small" />}
      >
        <TextField
          label="Observações gerais"
          value={values.observacao}
          onChange={(event) => setField('observacao', event.target.value)}
          error={!!fieldError('observacao')}
          helperText={fieldError('observacao')}
          placeholder="Validade, condições de pagamento, prazo de entrega..."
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
  )
}

export default OrcamentoForm
