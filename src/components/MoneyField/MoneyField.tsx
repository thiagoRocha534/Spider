import TextField from '@mui/material/TextField'
import { maskCurrency, parseCentsInput } from '../../utils/masks'

type MoneyFieldProps = {
  label: string
  /** Valor em centavos, como texto ("1990" = R$ 19,90). Vazio = não preenchido. */
  cents: string
  onChange: (cents: string) => void
  error?: string
  helperText?: string
  required?: boolean
  disabled?: boolean
  className?: string
  size?: 'small' | 'medium'
}

/** Campo de moeda digitado da direita para a esquerda: "1", "19", "199" -> "R$ 1,99". */
function MoneyField({
  label,
  cents,
  onChange,
  error,
  helperText,
  required,
  disabled,
  className,
  size,
}: MoneyFieldProps) {
  return (
    <TextField
      label={label}
      value={maskCurrency(cents)}
      onChange={(event) => onChange(parseCentsInput(event.target.value))}
      error={!!error}
      helperText={error ?? helperText}
      placeholder="R$ 0,00"
      required={required}
      disabled={disabled}
      size={size}
      className={className}
      slotProps={{ htmlInput: { inputMode: 'numeric' } }}
    />
  )
}

export default MoneyField
