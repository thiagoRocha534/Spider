import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'

type FilterSelectProps<T extends string> = {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  className?: string
}

/** Select de filtro na mesma altura do campo de busca. */
function FilterSelect<T extends string>({
  label,
  value,
  options,
  onChange,
  className = 'sm:w-44',
}: FilterSelectProps<T>) {
  return (
    <TextField
      select
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      size="small"
      className={className}
      slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
    >
      {options.map((option) => (
        <MenuItem key={option.value || 'all'} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  )
}

export default FilterSelect
