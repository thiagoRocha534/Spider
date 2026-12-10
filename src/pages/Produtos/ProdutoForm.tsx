import { useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import InventoryOutlinedIcon from '@mui/icons-material/InventoryOutlined'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import SellOutlinedIcon from '@mui/icons-material/SellOutlined'
import FormSection from '../../components/FormSection/FormSection'
import MoneyField from '../../components/MoneyField/MoneyField'
import { usePermissions } from '../../hooks/usePermissions'
import { useServerErrors } from '../../hooks/useServerErrors'
import {
  createProduto,
  deleteFoto,
  produtoKeys,
  uniqueFileNames,
  updateProduto,
} from '../../services/produtos'
import type { Produto, ProdutoFoto, SaveProdutoInput } from '../../services/produtos'
import { notifyError } from '../../utils/errors'
import { onlyDigits } from '../../utils/masks'
import { toCents } from '../../utils/money'
import { stockOf } from '../../utils/stock'
import ProdutoPhotosField from './ProdutoPhotosField'

type Values = {
  codigo: string
  descricao: string
  fornecedor: string
  marca: string
  /** Centavos, em texto. */
  valorAVista: string
  /** Só dígitos. */
  quantidadeAtual: string
  /** Fotos salvas que o usuário manteve. */
  fotos: ProdutoFoto[]
  /** Fotos novas, ainda só no navegador. */
  novasFotos: File[]
}

type Errors = Partial<
  Record<
    'codigo' | 'valorAVista' | 'quantidadeAtual' | 'descricao' | 'fornecedor' | 'marca',
    string
  >
>

function initialValues(produto?: Produto): Values {
  return {
    codigo: produto?.codigo ?? '',
    descricao: produto?.descricao ?? '',
    fornecedor: produto?.fornecedor ?? '',
    marca: produto?.marca ?? '',
    valorAVista: produto ? String(toCents(produto.valorAVista)) : '',
    // -1 (registro antigo) aparece como 0.
    quantidadeAtual: produto ? String(stockOf(produto.quantidadeAtual)) : '',
    fotos: produto?.fotos ?? [],
    novasFotos: [],
  }
}

function validate(values: Values): Errors {
  const errors: Errors = {}
  if (!values.codigo.trim()) errors.codigo = 'Informe o código do produto.'
  if (!Number(values.valorAVista)) errors.valorAVista = 'Informe o valor à vista.'
  if (values.quantidadeAtual === '') errors.quantidadeAtual = 'Informe a quantidade em estoque.'
  return errors
}

/**
 * Grava o produto e acerta as fotos:
 * - removeu todas as salvas: `apagarFotos` no próprio PUT;
 * - removeu só algumas: exclui uma a uma depois de salvar;
 * - fotos novas ganham nome único antes do envio (o backend recusa repetidos).
 */
async function saveProduto(produto: Produto | undefined, values: Values) {
  const removidas = produto
    ? produto.fotos.filter((foto) => !values.fotos.some((kept) => kept.id === foto.id))
    : []
  const apagarFotos = removidas.length > 0 && values.fotos.length === 0
  const nomesOcupados = apagarFotos ? [] : (produto?.fotos.map((foto) => foto.nome) ?? [])
  // Na edição, o estoque só vai se foi alterado: reenviar o valor carregado
  // desfaria baixas que alguma OS fez enquanto o formulário estava aberto.
  const estoqueAlterado =
    !produto || values.quantidadeAtual !== String(stockOf(produto.quantidadeAtual))

  const input: SaveProdutoInput = {
    dados: {
      codigo: values.codigo.trim(),
      descricao: values.descricao.trim() || null,
      fornecedor: values.fornecedor.trim() || null,
      marca: values.marca.trim() || null,
      valorAVista: Number(values.valorAVista || 0) / 100,
      ...(estoqueAlterado ? { quantidadeAtual: Number(values.quantidadeAtual || 0) } : {}),
    },
    novasFotos: uniqueFileNames(values.novasFotos, nomesOcupados),
    fotosMantidas: values.fotos.map((foto) => foto.nome),
    apagarFotos,
  }

  if (!produto) return createProduto(input)

  const saved = await updateProduto(produto.id, input)
  if (!apagarFotos && removidas.length > 0) {
    await Promise.all(removidas.map((foto) => deleteFoto(produto.id, foto.id)))
  }
  return saved
}

type ProdutoFormProps = {
  /** Produto a editar. Sem ele, cadastra um novo. */
  produto?: Produto
  onClose: () => void
}

/** Formulário de produto: identificação, preço e estoque, e fotos. */
function ProdutoForm({ produto, onClose }: ProdutoFormProps) {
  const isEdit = produto !== undefined
  const queryClient = useQueryClient()
  const [values, setValues] = useState(() => initialValues(produto))
  const [submitted, setSubmitted] = useState(false)
  const server = useServerErrors()
  const { can } = usePermissions()
  // Cadastrar já inclui definir preço e estoque; na edição, cada um tem permissão própria.
  const precoBloqueado = isEdit && !can('ALTERAR_PRECO_PRODUTO')
  const estoqueBloqueado = isEdit && !can('ALTERAR_ESTOQUE_PRODUTO')

  const clientErrors = validate(values)
  const errors: Errors = { ...(submitted ? clientErrors : {}), ...server.fields }

  const save = useMutation({
    mutationFn: () => saveProduto(produto, values),
    onSuccess: () => {
      // Lista, detalhe e fotos podem ter mudado.
      void queryClient.invalidateQueries({ queryKey: produtoKeys.all })
      toast.success(isEdit ? 'Produto atualizado.' : 'Produto cadastrado.')
      onClose()
    },
    onError: (error) => {
      server.capture(error)
      notifyError(error, 'Erro inesperado ao salvar o produto, tente novamente.')
    },
  })

  function setField<K extends keyof Values>(field: K, value: Values[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    server.clearField(field)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitted(true)
    if (Object.keys(clientErrors).length > 0) return
    save.mutate()
  }

  const disabled = save.isPending

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-6">
        <div className="flex flex-col gap-5">
          <FormSection
            title="Identificação"
            description="Código, descrição, fornecedor e marca."
            icon={<InventoryOutlinedIcon fontSize="small" />}
          >
            <TextField
              label="Código do produto"
              value={values.codigo}
              onChange={(event) => setField('codigo', event.target.value)}
              error={!!errors.codigo}
              helperText={errors.codigo}
              placeholder="CX6-BOMB"
              autoFocus={!isEdit}
              required
              disabled={disabled}
              className="sm:col-span-3"
            />
            <TextField
              label="Marca"
              value={values.marca}
              onChange={(event) => setField('marca', event.target.value)}
              error={!!errors.marca}
              helperText={errors.marca}
              placeholder="Bomber"
              disabled={disabled}
              className="sm:col-span-3"
            />
            <TextField
              label="Descrição do produto"
              value={values.descricao}
              onChange={(event) => setField('descricao', event.target.value)}
              error={!!errors.descricao}
              helperText={errors.descricao}
              placeholder='Alto-falante coaxial 6" 200W'
              disabled={disabled}
              className="sm:col-span-6"
            />
            <TextField
              label="Fornecedor"
              value={values.fornecedor}
              onChange={(event) => setField('fornecedor', event.target.value)}
              error={!!errors.fornecedor}
              helperText={errors.fornecedor}
              placeholder="Distribuidora Exemplo"
              disabled={disabled}
              className="sm:col-span-6"
            />
          </FormSection>

          <FormSection
            title="Preço e estoque"
            description="Valor à vista e quantidade disponível."
            icon={<SellOutlinedIcon fontSize="small" />}
          >
            <MoneyField
              label="Valor à vista"
              cents={values.valorAVista}
              onChange={(cents) => setField('valorAVista', cents)}
              error={errors.valorAVista}
              helperText={
                precoBloqueado
                  ? 'Sem permissão para alterar o preço. Fale com o master.'
                  : undefined
              }
              required
              disabled={disabled || precoBloqueado}
              className="sm:col-span-3"
            />
            <TextField
              label="Quantidade atual"
              value={values.quantidadeAtual}
              onChange={(event) =>
                setField('quantidadeAtual', onlyDigits(event.target.value).slice(0, 6))
              }
              error={!!errors.quantidadeAtual}
              helperText={
                errors.quantidadeAtual ??
                (estoqueBloqueado
                  ? 'Sem permissão para ajustar o estoque. As OS continuam dando baixa.'
                  : 'As OS baixam o estoque automaticamente.')
              }
              placeholder="0"
              required
              disabled={disabled || estoqueBloqueado}
              slotProps={{ htmlInput: { inputMode: 'numeric' } }}
              className="sm:col-span-3"
            />
          </FormSection>

          <FormSection
            title="Fotos"
            description="Para identificar o produto rapidamente."
            icon={<PhotoLibraryOutlinedIcon fontSize="small" />}
          >
            <ProdutoPhotosField
              produtoId={produto?.id ?? null}
              existing={values.fotos}
              files={values.novasFotos}
              onFilesChange={(novasFotos) => setField('novasFotos', novasFotos)}
              onRemoveExisting={(fotoId) =>
                setField(
                  'fotos',
                  values.fotos.filter((foto) => foto.id !== fotoId),
                )
              }
              disabled={disabled}
            />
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
          {disabled ? 'Salvando...' : isEdit ? 'Salvar alterações' : 'Cadastrar produto'}
        </Button>
      </div>
    </form>
  )
}

export default ProdutoForm
