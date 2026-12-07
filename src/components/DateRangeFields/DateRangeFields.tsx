import TextField from '@mui/material/TextField'

type DateRangeFieldsProps = {
  de: string
  ate: string
  onChange: (range: { de: string; ate: string }) => void
  /** Sufixo dos rótulos, para dizer qual data está sendo filtrada (ex.: "vencimento"). */
  subject?: string
}

/** Período "De/Até" (AAAA-MM-DD), inclusive. Vazio = sem limite daquele lado. */
function DateRangeFields({ de, ate, onChange, subject }: DateRangeFieldsProps) {
  const suffix = subject ? ` (${subject})` : ''
  return (
    <>
      <TextField
        label={`De${suffix}`}
        type="date"
        size="small"
        value={de}
        onChange={(event) => onChange({ de: event.target.value, ate })}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { max: ate || undefined } }}
        className="sm:w-44"
      />
      <TextField
        label={`Até${suffix}`}
        type="date"
        size="small"
        value={ate}
        onChange={(event) => onChange({ de, ate: event.target.value })}
        slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: de || undefined } }}
        className="sm:w-44"
      />
    </>
  )
}

export default DateRangeFields
