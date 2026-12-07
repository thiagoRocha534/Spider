import { createElement } from 'react'
import type { ReactElement } from 'react'
import type { DocumentProps } from '@react-pdf/renderer'
import { today } from '../../utils/today'
import type { ServiceDocument } from './serviceDocument'

/**
 * Gera o PDF do documento. O react-pdf e o componente são importados sob
 * demanda: a biblioteca é grande e só é necessária quando alguém imprime.
 */
export async function renderServiceDocumentPdf(doc: ServiceDocument) {
  const [{ pdf }, { default: ServiceDocumentPdf }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('./ServiceDocumentPdf'),
  ])

  const element = createElement(ServiceDocumentPdf, {
    doc,
    issuedAt: today(),
  }) as ReactElement<DocumentProps>
  return pdf(element).toBlob()
}
