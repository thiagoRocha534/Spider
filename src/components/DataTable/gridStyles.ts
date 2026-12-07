/** Itens por página das listagens. Fixo: o grid não oferece troca de tamanho. */
export const PAGE_SIZE = 10
export const ROW_HEIGHT = 64
export const HEADER_HEIGHT = 44
export const FOOTER_HEIGHT = 52

/** Altura de exatamente uma página cheia: o grid ocupa o mesmo espaço carregando ou não. */
export const GRID_HEIGHT = HEADER_HEIGHT + ROW_HEIGHT * PAGE_SIZE + FOOTER_HEIGHT

/** Borda entre linhas: mais clara que a do card, para separar sem pesar. */
const ROW_BORDER = '#eef1f5'

/** Visual comum dos DataGrids do sistema. */
export const gridSx = {
  border: 0,
  borderRadius: 0,
  bgcolor: 'background.paper',
  fontSize: 14,
  // Cabeçalho discreto: não compete com os dados.
  '& .MuiDataGrid-columnHeader, & .MuiDataGrid-filler, & .MuiDataGrid-scrollbarFiller': {
    bgcolor: '#fafbfc',
  },
  '& .MuiDataGrid-columnHeaderTitle': {
    fontSize: 12,
    fontWeight: 500,
    color: 'text.secondary',
    letterSpacing: '0.02em',
  },
  '& .MuiDataGrid-columnSeparator': { display: 'none' },
  '& .MuiDataGrid-columnHeaders, & .MuiDataGrid-columnHeader': { borderColor: ROW_BORDER },
  '& .MuiDataGrid-cell': { borderColor: ROW_BORDER, display: 'flex', alignItems: 'center' },
  '& .MuiDataGrid-cell--textRight': { justifyContent: 'flex-end' },
  '& .cell-muted': { color: 'text.secondary', fontVariantNumeric: 'tabular-nums' },
  '& .cell-strong': { fontWeight: 600, fontVariantNumeric: 'tabular-nums' },
  // Clique abre o registro; o contorno de foco de célula só polui.
  '& .MuiDataGrid-cell:focus, & .MuiDataGrid-cell:focus-within, & .MuiDataGrid-columnHeader:focus, & .MuiDataGrid-columnHeader:focus-within':
    { outline: 'none' },
  '& .MuiDataGrid-row:hover': { bgcolor: '#f7f9fd' },
  '& .MuiDataGrid-footerContainer': { borderColor: ROW_BORDER, minHeight: 52 },
  // Com uma única opção de tamanho, o seletor "Linhas por página" não tem o que escolher.
  '& .MuiTablePagination-selectLabel, & .MuiTablePagination-input': { display: 'none' },
  // Ações da linha só aparecem no hover (ou com foco). Em telas de toque, sempre visíveis.
  '@media (hover: hover)': {
    '& .row-actions': { opacity: 0, transition: 'opacity .15s' },
    '& .MuiDataGrid-row:hover .row-actions, & .MuiDataGrid-row:focus-within .row-actions': {
      opacity: 1,
    },
  },
}
