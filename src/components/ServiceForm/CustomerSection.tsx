import { useMutation } from '@tanstack/react-query'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import DirectionsCarOutlinedIcon from '@mui/icons-material/DirectionsCarOutlined'
import PersonOutlineRoundedIcon from '@mui/icons-material/PersonOutlineRounded'
import { formatCepAddress, getCep } from '../../services/cep'
import { ApiError } from '../../services/http'
import { maskCep, maskCpf, maskPhone, normalizePlate, onlyDigits } from '../../utils/masks'
import FormSection from '../FormSection/FormSection'
import type { CustomerErrors, CustomerField, CustomerValues } from './formValues'

type CustomerSectionProps = {
  values: CustomerValues
  errors: CustomerErrors
  onFieldChange: (field: CustomerField, value: string) => void
  /** Resposta da busca de CEP. O formulário só aplica se o CEP digitado ainda for esse. */
  onAddressFound: (cep: string, endereco: string) => void
  disabled: boolean
  autoFocus?: boolean
}

/** Texto de ajuda do CEP conforme a busca: carregando, achou, não achou. */
function cepHelper(status: 'idle' | 'pending' | 'success' | 'error', error: unknown) {
  if (status === 'pending') return 'Buscando endereço...'
  if (status === 'success') return 'Endereço preenchido. Confira e complete com o número.'
  if (status === 'error') {
    return error instanceof ApiError && error.status !== 404
      ? error.message
      : 'CEP não encontrado. Preencha o endereço manualmente.'
  }
  return 'Preenche o endereço automaticamente.'
}

/**
 * Seções "Cliente" e "Veículo", iguais na ordem de serviço e no orçamento.
 * O CEP busca o endereço (GET /cep/{cep}) assim que tem 8 dígitos; o endereço
 * continua editável para completar o número ou digitar à mão.
 */
function CustomerSection({
  values,
  errors,
  onFieldChange,
  onAddressFound,
  disabled,
  autoFocus,
}: CustomerSectionProps) {
  const cepLookup = useMutation({
    mutationFn: getCep,
    onSuccess: (cep, digits) => onAddressFound(digits, formatCepAddress(cep)),
  })

  function handleCepChange(raw: string) {
    const digits = onlyDigits(raw).slice(0, 8)
    onFieldChange('cep', digits)
    if (digits.length === 8) cepLookup.mutate(digits)
    else cepLookup.reset()
  }

  // Resposta de um CEP que já foi trocado não vale mais.
  const lookupStatus = cepLookup.variables === values.cep ? cepLookup.status : 'idle'

  return (
    <>
      <FormSection
        title="Cliente"
        description="Quem trouxe o veículo."
        icon={<PersonOutlineRoundedIcon fontSize="small" />}
      >
        <TextField
          label="Nome"
          value={values.cliente}
          onChange={(event) => onFieldChange('cliente', event.target.value)}
          error={!!errors.cliente}
          helperText={errors.cliente}
          autoComplete="off"
          autoFocus={autoFocus}
          required
          disabled={disabled}
          className="sm:col-span-4"
        />

        <TextField
          label="CPF"
          value={maskCpf(values.cpf)}
          onChange={(event) => onFieldChange('cpf', onlyDigits(event.target.value).slice(0, 11))}
          error={!!errors.cpf}
          helperText={errors.cpf}
          placeholder="000.000.000-00"
          required
          disabled={disabled}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          className="sm:col-span-2"
        />

        <TextField
          label="Telefone"
          value={maskPhone(values.telefone)}
          onChange={(event) =>
            onFieldChange('telefone', onlyDigits(event.target.value).slice(0, 11))
          }
          error={!!errors.telefone}
          helperText={errors.telefone}
          placeholder="(14) 99999-9999"
          required
          disabled={disabled}
          slotProps={{ htmlInput: { inputMode: 'tel' } }}
          className="sm:col-span-3"
        />

        <TextField
          label="CEP"
          value={maskCep(values.cep)}
          onChange={(event) => handleCepChange(event.target.value)}
          error={lookupStatus === 'error'}
          helperText={cepHelper(lookupStatus, cepLookup.error)}
          placeholder="00000-000"
          disabled={disabled}
          slotProps={{
            htmlInput: { inputMode: 'numeric' },
            input: {
              endAdornment: lookupStatus === 'pending' && (
                <InputAdornment position="end">
                  <CircularProgress size={16} aria-label="Buscando CEP" />
                </InputAdornment>
              ),
            },
          }}
          className="sm:col-span-3"
        />

        <TextField
          label="Endereço"
          value={values.endereco}
          onChange={(event) => onFieldChange('endereco', event.target.value)}
          error={!!errors.endereco}
          helperText={errors.endereco}
          placeholder="Rua, número, bairro, cidade/UF"
          disabled={disabled}
          className="sm:col-span-6"
        />
      </FormSection>

      <FormSection
        title="Veículo"
        description="Modelo, cor e placa."
        icon={<DirectionsCarOutlinedIcon fontSize="small" />}
      >
        <TextField
          label="Veículo"
          value={values.veiculo}
          onChange={(event) => onFieldChange('veiculo', event.target.value)}
          error={!!errors.veiculo}
          helperText={errors.veiculo}
          placeholder="Honda Civic"
          required
          disabled={disabled}
          className="sm:col-span-2"
        />

        <TextField
          label="Cor"
          value={values.cor}
          onChange={(event) => onFieldChange('cor', event.target.value)}
          error={!!errors.cor}
          helperText={errors.cor}
          placeholder="Prata"
          disabled={disabled}
          className="sm:col-span-2"
        />

        <TextField
          label="Placa"
          value={values.placa}
          onChange={(event) => onFieldChange('placa', normalizePlate(event.target.value))}
          error={!!errors.placa}
          helperText={errors.placa}
          placeholder="ABC1D23"
          required
          disabled={disabled}
          slotProps={{ htmlInput: { autoCapitalize: 'characters' } }}
          className="sm:col-span-2"
        />
      </FormSection>
    </>
  )
}

export default CustomerSection
