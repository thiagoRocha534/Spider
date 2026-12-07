import { useEffect, useEffectEvent, useState } from 'react'
import type { FormEvent } from 'react'
import TextField from '@mui/material/TextField'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import CircularProgress from '@mui/material/CircularProgress'
import SearchIcon from '@mui/icons-material/Search'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'

/** Espera depois da última tecla antes de buscar, como pede o guia da API. */
const DEBOUNCE_MS = 300

type SearchFieldProps = {
  /** Valor aplicado (o que está filtrando agora). */
  value: string
  /** Recebe o texto sem espaços nas pontas, depois do debounce ou no Enter. */
  onSearch: (value: string) => void
  placeholder: string
  ariaLabel: string
  /** Mostra o spinner dentro do campo enquanto a lista recarrega. */
  loading?: boolean
  /** Ajusta o texto enquanto digita (ex.: placa em maiúsculas). */
  normalize?: (value: string) => string
  className?: string
  autoFocus?: boolean
}

/**
 * Campo de busca com debounce: aplica quando a pessoa para de digitar, não a
 * cada tecla, para não sair uma requisição por letra. Enter aplica na hora.
 */
function SearchField({
  value,
  onSearch,
  placeholder,
  ariaLabel,
  loading = false,
  normalize,
  className = '',
  autoFocus,
}: SearchFieldProps) {
  const [text, setText] = useState(value)

  /**
   * O filtro também pode mudar de fora (botão "Limpar filtros"). Nesse caso o
   * campo acompanha; quando a mudança veio do próprio debounce, os textos já batem.
   */
  const [lastValue, setLastValue] = useState(value)
  if (value !== lastValue) {
    setLastValue(value)
    if (value !== text.trim()) setText(value)
  }

  const apply = useEffectEvent((next: string) => onSearch(next))

  useEffect(() => {
    const next = text.trim()
    if (next === value) return
    const timer = setTimeout(() => apply(next), DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [text, value])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Eventos do React atravessam portais: dentro de um Dialog aberto por um
    // formulário (seletor de produtos da OS), o Enter salvaria a OS junto.
    event.stopPropagation()
    onSearch(text.trim())
  }

  function handleClear() {
    setText('')
    onSearch('')
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={className}>
      <TextField
        value={text}
        onChange={(event) =>
          setText(normalize ? normalize(event.target.value) : event.target.value)
        }
        placeholder={placeholder}
        fullWidth
        autoFocus={autoFocus}
        slotProps={{
          htmlInput: { 'aria-label': ariaLabel, type: 'search', enterKeyHint: 'search' },
          input: {
            sx: {
              // Mesma altura dos selects e datas (size="small") da barra de filtros.
              height: 40,
              // Esconde o "x" nativo do input search: o nosso já faz isso.
              '& input::-webkit-search-cancel-button': { display: 'none' },
            },
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
            endAdornment: (loading || text) && (
              <InputAdornment position="end" sx={{ gap: 0.5 }}>
                {loading && (
                  <CircularProgress
                    size={16}
                    aria-label="Buscando"
                    sx={{ color: 'text.secondary' }}
                  />
                )}
                {text && (
                  <IconButton
                    size="small"
                    edge="end"
                    onClick={handleClear}
                    aria-label="Limpar busca"
                  >
                    <CloseRoundedIcon fontSize="small" />
                  </IconButton>
                )}
              </InputAdornment>
            ),
          },
        }}
      />
    </form>
  )
}

export default SearchField
