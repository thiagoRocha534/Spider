import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import { STATUS_PAGAMENTO_LABEL } from '../../constants/labels'
import { WORKSHOP } from '../../constants/workshop'
import { formatDate } from '../../utils/formatDate'
import { maskCpf, maskPhone } from '../../utils/masks'
import { formatBRL } from '../../utils/money'
import { breakLongWords } from '../Pdf/breakLongWords'
import PdfField from '../Pdf/PdfField'
import PdfFooter from '../Pdf/PdfFooter'
import PdfHeader from '../Pdf/PdfHeader'
import { COLORS, pdfStyles } from '../Pdf/pdfStyles'
import { DOCUMENT_TITLE } from './serviceDocument'
import type { ServiceDocument } from './serviceDocument'

/** Largura de cada coluna da tabela de produtos; somam 100%. */
const COLUMNS = { quantity: '9%', code: '16%', description: '41%', unitPrice: '17%', total: '17%' }

const styles = StyleSheet.create({
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontFamily: 'Helvetica-Bold', fontSize: 13, color: COLORS.deepBlack },
  status: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 8,
    letterSpacing: 1,
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: 8,
  },

  table: { borderWidth: 1, borderColor: COLORS.line, borderRadius: 4 },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: COLORS.lightRed,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  headCell: {
    paddingVertical: 6,
    paddingHorizontal: 6,
    fontFamily: 'Helvetica-Bold',
    fontSize: 7.5,
    color: COLORS.spiderRed,
    letterSpacing: 0.8,
  },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: COLORS.line },
  rowLast: { borderBottomWidth: 0 },
  rowStriped: { backgroundColor: '#f7f9fc' },
  cell: { paddingVertical: 6, paddingHorizontal: 6 },
  right: { textAlign: 'right' },
  center: { textAlign: 'center' },

  textBox: {
    backgroundColor: COLORS.lightRed,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.spiderRed,
    borderRadius: 4,
    padding: 10,
  },

  totals: { marginTop: 4, marginLeft: 'auto', width: '48%' },
  totalLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  totalLabel: { color: COLORS.muted },
  grandTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingVertical: 7,
    paddingHorizontal: 10,
    backgroundColor: COLORS.deepBlack,
    color: COLORS.white,
    borderRadius: 4,
  },
  grandTotalLabel: { fontFamily: 'Helvetica-Bold', fontSize: 9, letterSpacing: 1.5 },
  grandTotalValue: { fontFamily: 'Helvetica-Bold', fontSize: 13 },
})

type ServiceDocumentPdfProps = {
  doc: ServiceDocument
  /** Data de emissão em AAAA-MM-DD. */
  issuedAt: string
}

/** PDF da ordem de serviço ou do orçamento. Mudou aqui, ajuste o ServiceDocumentPreview. */
function ServiceDocumentPdf({ doc, issuedAt }: ServiceDocumentPdfProps) {
  const title = `${DOCUMENT_TITLE[doc.kind]} Nº ${doc.numero}`
  const serviceDescription = doc.descricaoServico.trim()
  const paid = doc.statusPagamento === 'PAGO'

  return (
    <Document title={title} author={WORKSHOP.tradeName} creator={WORKSHOP.tradeName}>
      <Page size="A4" style={pdfStyles.page}>
        <PdfHeader issuedAt={issuedAt} showPhone />

        <View style={pdfStyles.body}>
          <View style={[pdfStyles.section, styles.titleRow]} wrap={false}>
            <Text style={styles.title}>{title}</Text>
            {doc.statusPagamento && (
              <Text
                style={[
                  styles.status,
                  paid
                    ? { backgroundColor: '#e7f6ee', color: '#047857' }
                    : { backgroundColor: '#fdf3e1', color: '#92400e' },
                ]}
              >
                {STATUS_PAGAMENTO_LABEL[doc.statusPagamento].toUpperCase()}
              </Text>
            )}
          </View>

          <View style={pdfStyles.section} wrap={false}>
            <Text style={pdfStyles.sectionTitle}>CLIENTE</Text>
            <View style={pdfStyles.fields}>
              <PdfField label="Nome" value={doc.cliente} width="50%" />
              <PdfField label="CPF" value={maskCpf(doc.cpf)} width="25%" />
              <PdfField label="Telefone" value={maskPhone(doc.telefone)} width="25%" />
              <PdfField label="Endereço" value={doc.endereco} width="100%" />
            </View>
          </View>

          <View style={pdfStyles.section} wrap={false}>
            <Text style={pdfStyles.sectionTitle}>VEÍCULO</Text>
            <View style={pdfStyles.fields}>
              <PdfField label="Veículo" value={doc.veiculo} width="40%" />
              <PdfField label="Cor" value={doc.cor} width="20%" />
              <PdfField label="Placa" value={doc.placa} width="20%" />
              <PdfField
                label={doc.kind === 'os' ? 'Data do serviço' : 'Data do orçamento'}
                value={formatDate(doc.data)}
                width="20%"
              />
            </View>
          </View>

          {doc.itens.length > 0 && (
            <View style={pdfStyles.section}>
              <Text style={pdfStyles.sectionTitle}>PRODUTOS</Text>
              <View style={styles.table}>
                <View style={styles.tableHead} fixed>
                  <Text style={[styles.headCell, styles.center, { width: COLUMNS.quantity }]}>
                    QTD.
                  </Text>
                  <Text style={[styles.headCell, { width: COLUMNS.code }]}>CÓDIGO</Text>
                  <Text style={[styles.headCell, { width: COLUMNS.description }]}>PRODUTO</Text>
                  <Text style={[styles.headCell, styles.right, { width: COLUMNS.unitPrice }]}>
                    PREÇO UNIT.
                  </Text>
                  <Text style={[styles.headCell, styles.right, { width: COLUMNS.total }]}>
                    SUBTOTAL
                  </Text>
                </View>

                {doc.itens.map((item, index) => (
                  <View
                    key={item.key}
                    wrap={false}
                    style={[
                      styles.row,
                      index % 2 === 1 ? styles.rowStriped : {},
                      index === doc.itens.length - 1 ? styles.rowLast : {},
                    ]}
                  >
                    <Text style={[styles.cell, styles.center, { width: COLUMNS.quantity }]}>
                      {item.quantidade}
                    </Text>
                    <Text
                      style={[styles.cell, { width: COLUMNS.code }]}
                      hyphenationCallback={breakLongWords}
                    >
                      {item.codigo}
                    </Text>
                    <Text
                      style={[styles.cell, { width: COLUMNS.description }]}
                      hyphenationCallback={breakLongWords}
                    >
                      {item.descricao}
                    </Text>
                    <Text style={[styles.cell, styles.right, { width: COLUMNS.unitPrice }]}>
                      {formatBRL(item.valorUnitario)}
                    </Text>
                    <Text style={[styles.cell, styles.right, { width: COLUMNS.total }]}>
                      {formatBRL(item.subtotal)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* O valor do serviço sai nos totais; aqui só a descrição do que foi feito. */}
          {serviceDescription && (
            <View style={pdfStyles.section} wrap={false}>
              <Text style={pdfStyles.sectionTitle}>SERVIÇO</Text>
              <View style={styles.textBox}>
                <Text hyphenationCallback={breakLongWords}>{serviceDescription}</Text>
              </View>
            </View>
          )}

          <View style={[pdfStyles.section, styles.totals]} wrap={false}>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Produtos</Text>
              <Text>{formatBRL(doc.valorProdutos)}</Text>
            </View>
            <View style={styles.totalLine}>
              <Text style={styles.totalLabel}>Serviço (mão de obra)</Text>
              <Text>{formatBRL(doc.valorServico)}</Text>
            </View>
            {doc.desconto > 0 && (
              <View style={styles.totalLine}>
                <Text style={styles.totalLabel}>Desconto</Text>
                <Text>- {formatBRL(doc.desconto)}</Text>
              </View>
            )}
            <View style={styles.grandTotal}>
              <Text style={styles.grandTotalLabel}>TOTAL</Text>
              <Text style={styles.grandTotalValue}>{formatBRL(doc.valorTotal)}</Text>
            </View>
          </View>

          {doc.observacao.trim() !== '' && (
            <View style={pdfStyles.section}>
              <Text style={pdfStyles.sectionTitle}>OBSERVAÇÕES</Text>
              <View style={styles.textBox}>
                <Text hyphenationCallback={breakLongWords}>{doc.observacao.trim()}</Text>
              </View>
            </View>
          )}
        </View>

        <PdfFooter />
      </Page>
    </Document>
  )
}

export default ServiceDocumentPdf
