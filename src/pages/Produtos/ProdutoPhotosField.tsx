import { useId, useState } from 'react'
import type { ChangeEvent, DragEvent, ReactNode } from 'react'
import IconButton from '@mui/material/IconButton'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined'
import ProdutoFoto, { BlobImage } from '../../components/ProdutoFoto/ProdutoFoto'
import { FOTOS_MAX_BYTES } from '../../services/produtos'
import type { ProdutoFoto as Foto } from '../../services/produtos'

type ProdutoPhotosFieldProps = {
  /** Produto salvo (edição): as fotos dele são baixadas com o token. */
  produtoId: number | null
  /** Fotos salvas que continuam no produto. */
  existing: Foto[]
  /** Arquivos escolhidos agora, ainda não enviados. */
  files: File[]
  onFilesChange: (files: File[]) => void
  onRemoveExisting: (fotoId: number) => void
  disabled?: boolean
}

/** 1536000 -> "1,5 MB". */
function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} KB`
  }
  return `${(bytes / 1024 / 1024).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`
}

/** Mesmo arquivo escolhido duas vezes não entra repetido. */
const fileKey = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

function Thumb({
  children,
  label,
  onRemove,
  disabled,
}: {
  children: ReactNode
  label: string
  onRemove: () => void
  disabled?: boolean
}) {
  return (
    <li className="relative size-20 shrink-0 overflow-hidden rounded-lg border border-line">
      {children}
      <IconButton
        size="small"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remover ${label}`}
        sx={{
          position: 'absolute',
          top: 2,
          right: 2,
          bgcolor: 'rgba(15, 23, 42, 0.55)',
          color: '#fff',
          '&:hover': { bgcolor: 'rgba(15, 23, 42, 0.75)' },
        }}
      >
        <CloseRoundedIcon fontSize="small" />
      </IconButton>
    </li>
  )
}

/**
 * Fotos do produto: várias imagens do computador ou, no celular, da galeria ou
 * câmera. Também aceita arrastar. Até 100 MB de arquivos novos por gravação.
 */
function ProdutoPhotosField({
  produtoId,
  existing,
  files,
  onFilesChange,
  onRemoveExisting,
  disabled,
}: ProdutoPhotosFieldProps) {
  const inputId = useId()
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const totalBytes = files.reduce((sum, file) => sum + file.size, 0)

  function addFiles(selected: File[]) {
    const images = selected.filter((file) => file.type.startsWith('image/'))
    if (images.length < selected.length) setError('Só imagens são aceitas como foto do produto.')
    else setError(null)

    const known = new Set(files.map(fileKey))
    const added = images.filter((file) => !known.has(fileKey(file)))
    const nextTotal = totalBytes + added.reduce((sum, file) => sum + file.size, 0)
    if (nextTotal > FOTOS_MAX_BYTES) {
      setError(`As fotos novas passam de ${formatBytes(FOTOS_MAX_BYTES)}. Escolha imagens menores.`)
      return
    }
    if (added.length > 0) onFilesChange([...files, ...added])
  }

  function handleInput(event: ChangeEvent<HTMLInputElement>) {
    addFiles(Array.from(event.target.files ?? []))
    // Limpa o input para permitir escolher de novo o mesmo arquivo depois de removê-lo.
    event.target.value = ''
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    if (!disabled) addFiles(Array.from(event.dataTransfer.files))
  }

  const hasItems = existing.length > 0 || files.length > 0

  return (
    <div className="flex flex-col gap-2 sm:col-span-6">
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={[
          'flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed px-4 py-5 text-center transition-colors',
          dragging
            ? 'border-spider-red bg-light-red'
            : 'border-line-strong hover:border-spider-red',
          disabled ? 'pointer-events-none opacity-60' : '',
        ].join(' ')}
      >
        <CloudUploadOutlinedIcon className="text-spider-red" />
        <span className="text-sm font-medium">Adicionar fotos</span>
        <span className="text-xs text-content-subtle">
          Clique ou arraste imagens aqui. Até {formatBytes(FOTOS_MAX_BYTES)} por envio.
        </span>
        <input
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          onChange={handleInput}
          disabled={disabled}
          className="sr-only"
        />
      </label>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}

      {hasItems && (
        <ul className="flex flex-wrap gap-3 pt-1" aria-label="Fotos do produto">
          {existing.map((foto) => (
            <Thumb
              key={`foto-${foto.id}`}
              label={foto.nome}
              onRemove={() => onRemoveExisting(foto.id)}
              disabled={disabled}
            >
              {produtoId !== null && (
                <ProdutoFoto
                  produtoId={produtoId}
                  fotoId={foto.id}
                  alt={foto.nome}
                  className="size-full"
                />
              )}
            </Thumb>
          ))}
          {files.map((file, index) => (
            <Thumb
              key={fileKey(file)}
              label={file.name}
              onRemove={() => onFilesChange(files.filter((_, i) => i !== index))}
              disabled={disabled}
            >
              <BlobImage blob={file} alt={file.name} className="size-full object-cover" />
            </Thumb>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <span className="text-xs text-content-subtle">
          {files.length} {files.length === 1 ? 'foto nova' : 'fotos novas'} (
          {formatBytes(totalBytes)}) · enviadas ao salvar
        </span>
      )}
    </div>
  )
}

export default ProdutoPhotosField
