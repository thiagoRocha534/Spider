import { useState } from 'react'
import { documentFileName } from '../components/ServiceDocument/serviceDocument'
import type { ServiceDocument } from '../components/ServiceDocument/serviceDocument'
import { renderServiceDocumentPdf } from '../components/ServiceDocument/renderServiceDocumentPdf'
import { saveBlob } from '../utils/download'
import { notifyError } from '../utils/errors'

/** Quanto tempo a URL do PDF aberto continua válida (para recarregar a aba). */
const PDF_URL_LIFETIME_MS = 5 * 60_000

const LOADING_PAGE =
  '<title>Gerando PDF…</title><p style="font:15px system-ui,sans-serif;padding:24px;color:#5a6472">Gerando PDF…</p>'

/**
 * Imprimir OS/orçamento: gera o PDF e o abre numa aba nova, no visualizador do
 * navegador, onde dá para imprimir ou salvar.
 *
 * A aba é aberta já no clique, antes de qualquer await: depois disso o
 * navegador trataria como pop-up e bloquearia. Se mesmo assim for bloqueada,
 * o PDF é baixado como arquivo.
 *
 * `pendingKey` diz qual registro está gerando (para o spinner na linha certa).
 */
export function usePrintDocument() {
  const [pendingKey, setPendingKey] = useState<string | number | null>(null)

  async function print(key: string | number, load: () => Promise<ServiceDocument>) {
    const tab = window.open('', '_blank')
    tab?.document.write(LOADING_PAGE)
    setPendingKey(key)

    try {
      const doc = await load()
      const blob = await renderServiceDocumentPdf(doc)
      if (tab && !tab.closed) {
        const url = URL.createObjectURL(blob)
        tab.location.href = url
        setTimeout(() => URL.revokeObjectURL(url), PDF_URL_LIFETIME_MS)
      } else {
        saveBlob(blob, documentFileName(doc))
      }
    } catch (error) {
      tab?.close()
      notifyError(error, 'Não foi possível gerar o PDF, tente novamente.')
    } finally {
      setPendingKey(null)
    }
  }

  return { print, pendingKey }
}
