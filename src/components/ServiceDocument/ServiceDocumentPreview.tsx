import { STATUS_PAGAMENTO_LABEL } from '../../constants/labels'
import { formatDate } from '../../utils/formatDate'
import { maskCpf, maskPhone } from '../../utils/masks'
import { formatBRL } from '../../utils/money'
import PreviewField from '../PdfPreview/PreviewField'
import PreviewPage from '../PdfPreview/PreviewPage'
import PreviewSection from '../PdfPreview/PreviewSection'
import { DOCUMENT_TITLE } from './serviceDocument'
import type { ServiceDocument } from './serviceDocument'

/** Mesmas proporções das colunas do ServiceDocumentPdf (9 / 16 / 41 / 17 / 17). */
const TABLE_COLUMNS = 'grid grid-cols-[9fr_16fr_41fr_17fr_17fr]'

/**
 * Pré-visualização em HTML do documento, espelhando o ServiceDocumentPdf.
 * Mudou o PDF, ajuste aqui também.
 */
function ServiceDocumentPreview({ doc }: { doc: ServiceDocument }) {
  const serviceDescription = doc.descricaoServico.trim()

  return (
    <PreviewPage showPhone>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-bold tracking-wide text-deep-black">
          {DOCUMENT_TITLE[doc.kind]} Nº {doc.numero}
        </span>
        {doc.statusPagamento && (
          <span
            className={`rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wider ${doc.statusPagamento === 'PAGO' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}
          >
            {STATUS_PAGAMENTO_LABEL[doc.statusPagamento].toUpperCase()}
          </span>
        )}
      </div>

      <PreviewSection title="CLIENTE">
        <div className="grid grid-cols-4 gap-x-3 gap-y-2">
          <PreviewField label="Nome" value={doc.cliente} className="col-span-2" />
          <PreviewField label="CPF" value={maskCpf(doc.cpf)} />
          <PreviewField label="Telefone" value={maskPhone(doc.telefone)} />
          <PreviewField label="Endereço" value={doc.endereco} className="col-span-4" />
        </div>
      </PreviewSection>

      <PreviewSection title="VEÍCULO">
        <div className="grid grid-cols-5 gap-x-3 gap-y-2">
          <PreviewField label="Veículo" value={doc.veiculo} className="col-span-2" />
          <PreviewField label="Cor" value={doc.cor} />
          <PreviewField label="Placa" value={doc.placa} />
          <PreviewField
            label={doc.kind === 'os' ? 'Data do serviço' : 'Data do orçamento'}
            value={formatDate(doc.data)}
          />
        </div>
      </PreviewSection>

      {doc.itens.length > 0 && (
        <PreviewSection title="PRODUTOS">
          <div className="overflow-hidden rounded border border-line-strong">
            <div
              className={`${TABLE_COLUMNS} border-b border-line-strong bg-light-red text-[8.5px] font-bold tracking-[0.08em] text-spider-red`}
            >
              <span className="px-1.5 py-1.5 text-center">QTD.</span>
              <span className="px-1.5 py-1.5">CÓDIGO</span>
              <span className="px-1.5 py-1.5">PRODUTO</span>
              <span className="px-1.5 py-1.5 text-right">PREÇO UNIT.</span>
              <span className="px-1.5 py-1.5 text-right">SUBTOTAL</span>
            </div>
            {doc.itens.map((item, index) => (
              <div
                key={item.key}
                className={`${TABLE_COLUMNS} border-b border-line-strong last:border-b-0 ${index % 2 === 1 ? 'bg-[#f7f9fc]' : ''}`}
              >
                <span className="px-1.5 py-1.5 text-center tabular-nums">{item.quantidade}</span>
                <span className="px-1.5 py-1.5 wrap-break-word">{item.codigo}</span>
                <span className="px-1.5 py-1.5 wrap-break-word">{item.descricao}</span>
                <span className="px-1.5 py-1.5 text-right tabular-nums">
                  {formatBRL(item.valorUnitario)}
                </span>
                <span className="px-1.5 py-1.5 text-right tabular-nums">
                  {formatBRL(item.subtotal)}
                </span>
              </div>
            ))}
          </div>
        </PreviewSection>
      )}

      {serviceDescription && (
        <PreviewSection title="SERVIÇO">
          <p className="rounded border-l-[3px] border-spider-red bg-light-red p-3 wrap-break-word whitespace-pre-wrap">
            {serviceDescription}
          </p>
        </PreviewSection>
      )}

      <div className="ml-auto flex w-[48%] min-w-56 flex-col whitespace-nowrap">
        <div className="flex justify-between px-2.5 py-0.5">
          <span className="text-content-muted">Produtos</span>
          <span className="tabular-nums">{formatBRL(doc.valorProdutos)}</span>
        </div>
        <div className="flex justify-between px-2.5 py-0.5">
          <span className="text-content-muted">Serviço (mão de obra)</span>
          <span className="tabular-nums">{formatBRL(doc.valorServico)}</span>
        </div>
        {doc.desconto > 0 && (
          <div className="flex justify-between px-2.5 py-0.5">
            <span className="text-content-muted">Desconto</span>
            <span className="tabular-nums">- {formatBRL(doc.desconto)}</span>
          </div>
        )}
        <div className="mt-1 flex items-center justify-between gap-3 rounded bg-deep-black px-2.5 py-1.5 text-white">
          <span className="text-[10px] font-bold tracking-[0.15em]">TOTAL</span>
          <span className="text-[14px] font-bold tabular-nums">{formatBRL(doc.valorTotal)}</span>
        </div>
      </div>

      {doc.observacao.trim() !== '' && (
        <PreviewSection title="OBSERVAÇÕES">
          <p className="rounded border-l-[3px] border-spider-red bg-light-red p-3 wrap-break-word whitespace-pre-wrap">
            {doc.observacao.trim()}
          </p>
        </PreviewSection>
      )}
    </PreviewPage>
  )
}

export default ServiceDocumentPreview
