import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import Skeleton from '@mui/material/Skeleton'
import BrokenImageOutlinedIcon from '@mui/icons-material/BrokenImageOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import { downloadFoto, produtoKeys } from '../../services/produtos'

type BlobImageProps = {
  blob: Blob
  alt: string
  className?: string
}

/**
 * `<img>` de um Blob/File. A URL temporária nasce no ref e é revogada na
 * limpeza do ref (React 19), sem state nem effect — e sem vazar memória.
 */
export function BlobImage({ blob, alt, className }: BlobImageProps) {
  const ref = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return
      const url = URL.createObjectURL(blob)
      img.src = url
      return () => URL.revokeObjectURL(url)
    },
    [blob],
  )
  return <img ref={ref} alt={alt} className={className} />
}

type ProdutoFotoProps = {
  produtoId: number
  /** Sem foto, mostra o ícone de produto. */
  fotoId: number | undefined
  alt: string
  /** Tamanho e moldura (ex.: "size-10 rounded-lg border border-line"). */
  className: string
}

/**
 * Foto de produto baixada com o token (GET /produtos/{id}/fotos/{fotoId}).
 * O `<img src>` direto não levaria o Bearer, então o arquivo vem como blob e
 * fica em cache: a mesma foto não é baixada de novo ao trocar de página.
 */
function ProdutoFoto({ produtoId, fotoId, alt, className }: ProdutoFotoProps) {
  const query = useQuery({
    queryKey: produtoKeys.foto(produtoId, fotoId ?? 0),
    queryFn: ({ signal }) => downloadFoto(produtoId, fotoId!, signal),
    enabled: fotoId !== undefined,
    staleTime: Infinity,
  })

  const frame = `flex shrink-0 items-center justify-center overflow-hidden ${className}`

  if (fotoId === undefined) {
    return (
      <span className={`${frame} bg-light-red text-spider-red`} aria-hidden="true">
        <Inventory2OutlinedIcon fontSize="small" />
      </span>
    )
  }
  if (query.isPending) {
    return <Skeleton variant="rectangular" className={`shrink-0 ${className}`} />
  }
  if (query.isError) {
    return (
      <span className={`${frame} bg-canvas text-content-subtle`} title="Foto indisponível">
        <BrokenImageOutlinedIcon fontSize="small" />
      </span>
    )
  }
  return <BlobImage blob={query.data} alt={alt} className={`shrink-0 object-cover ${className}`} />
}

export default ProdutoFoto
