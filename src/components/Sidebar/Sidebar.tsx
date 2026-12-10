import type { ComponentType } from 'react'
import { useAtomValue, useSetAtom } from 'jotai'
import { NavLink } from 'react-router'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import type { SvgIconProps } from '@mui/material/SvgIcon'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined'
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined'
import LogoutIcon from '@mui/icons-material/Logout'
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined'
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined'
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined'
import { usePermissions } from '../../hooks/usePermissions'
import { openSignOutDialogAtom, userEmailAtom } from '../../store'
import Brand from '../Brand/Brand'

export const SIDEBAR_WIDTH = 248

type NavItem = { to: string; label: string; icon: ComponentType<SvgIconProps> }

/** Uma entrada por página do sistema, na ordem do fluxo da oficina. */
const NAV_ITEMS: NavItem[] = [
  { to: '/atendimentos', label: 'Atendimentos', icon: AssignmentOutlinedIcon },
  { to: '/contas-a-receber', label: 'Contas a receber', icon: PaymentsOutlinedIcon },
  { to: '/contas-a-pagar', label: 'Contas a pagar', icon: ReceiptLongOutlinedIcon },
  { to: '/orcamentos', label: 'Orçamentos', icon: DescriptionOutlinedIcon },
  { to: '/produtos', label: 'Produtos', icon: Inventory2OutlinedIcon },
]

/** Gestão de usuários e permissões: só o master vê. */
const MASTER_NAV_ITEMS: NavItem[] = [
  { to: '/usuarios', label: 'Usuários', icon: ManageAccountsOutlinedIcon },
]

type SidebarProps = {
  /** Gaveta do mobile aberta? No desktop a sidebar fica sempre visível. */
  mobileOpen: boolean
  onMobileClose: () => void
}

const navItemClass =
  'flex h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left text-sm font-medium transition-colors'
const navIdleClass = 'text-content-muted hover:bg-canvas hover:text-content'
const navActiveClass = 'bg-light-red text-spider-red'

/**
 * Menu lateral global. Desktop (md+): coluna fixa à esquerda, com a marca no
 * topo e o usuário no rodapé. Mobile: gaveta aberta pelo botão do Header.
 * Cada item continua ativo nas sub-rotas (ex.: /atendimentos/12).
 */
function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const openSignOut = useSetAtom(openSignOutDialogAtom)
  const email = useAtomValue(userEmailAtom)
  const { usuario, isMaster } = usePermissions()
  const navItems = isMaster ? [...NAV_ITEMS, ...MASTER_NAV_ITEMS] : NAV_ITEMS

  function signOut() {
    // No mobile a gaveta fecha antes de abrir a modal, para não ficar por trás dela.
    onMobileClose()
    openSignOut()
  }

  const content = (
    <div className="flex h-full flex-col gap-6 bg-surface px-4 py-5">
      <div className="px-2">
        <Brand className="size-14" />
      </div>

      <nav aria-label="Menu principal" className="flex flex-col gap-1">
        <span className="px-3 pb-1.5 text-[11px] font-semibold tracking-[0.08em] text-content-subtle uppercase">
          Menu
        </span>
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onMobileClose}
            className={({ isActive }) =>
              `${navItemClass} ${isActive ? navActiveClass : navIdleClass}`
            }
          >
            <Icon sx={{ fontSize: 20 }} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* Usuário e Sair no rodapé, longe das ações do dia a dia. */}
      <div className="mt-auto flex items-center gap-3 rounded-xl border border-line p-3">
        <div
          aria-hidden="true"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-light-red text-sm font-semibold text-spider-red uppercase"
        >
          {(email ?? 'U').charAt(0)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate text-[13px] font-semibold">{email ?? 'Usuário'}</span>
          <span className="text-xs text-content-muted">
            {usuario ? (isMaster ? 'Master' : 'Usuário comum') : 'Conectado'}
          </span>
        </div>
        <Tooltip title="Sair">
          <IconButton
            onClick={signOut}
            aria-label="Sair"
            size="small"
            sx={{
              color: 'text.secondary',
              '&:hover': { color: 'primary.main', bgcolor: 'primary.light' },
            }}
          >
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </div>
    </div>
  )

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: SIDEBAR_WIDTH, borderRight: 0 },
        }}
      >
        {content}
      </Drawer>

      {/* Desktop: sticky na altura da tela, para Sair continuar à mão ao rolar a lista. */}
      <aside
        className="sticky top-0 hidden h-dvh shrink-0 border-r border-line md:block"
        style={{ width: SIDEBAR_WIDTH }}
      >
        {content}
      </aside>
    </>
  )
}

export default Sidebar
