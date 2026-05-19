import { useState } from 'react'
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard, Package, ShoppingBag, Users,
  BarChart3, LogOut, Menu, X, ChevronRight, Leaf, Sun, Moon
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { NewOrdersProvider, useNewOrders } from '../../context/NewOrdersContext'

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { to: '/admin/produtos', label: 'Produtos', icon: Package },
  { to: '/admin/pedidos', label: 'Pedidos', icon: ShoppingBag },
  { to: '/admin/clientes', label: 'Clientes', icon: Users },
  { to: '/admin/financeiro', label: 'Financeiro', icon: BarChart3 },
]

function AdminLayoutInner() {
  const { user, logout } = useAuth()
  const { dark, toggle } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const { count: newOrdersCount } = useNewOrders()

  const isActive = (item) => item.exact
    ? location.pathname === item.to
    : location.pathname.startsWith(item.to)

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0f0d] flex">
      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.25 }}
            className="fixed z-40 w-64 h-screen bg-white dark:bg-[#0d1612] border-r border-slate-200 dark:border-slate-800/60 flex flex-col"
          >
            {/* Logo */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800/60">
              <Link to="/" className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-forest-700 dark:bg-forest-600 flex items-center justify-center flex-shrink-0">
                  <Leaf size={20} className="text-white" />
                </div>
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">Raízes e Ervas</p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 tracking-widest font-semibold uppercase">Admin</p>
                </div>
              </Link>
            </div>

            {/* Nav */}
            <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
              {navItems.map(item => {
                const active = isActive(item)
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group ${
                      active
                        ? 'bg-forest-700 dark:bg-forest-600 text-white shadow-sm shadow-forest-700/20'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <item.icon size={17} className={active ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-700 dark:group-hover:text-slate-300'} />
                    <span className="flex-1">{item.label}</span>
                    {item.to === '/admin/pedidos' && newOrdersCount > 0 && (
                      <motion.span
                        key={newOrdersCount}
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center ${
                          active ? 'bg-white/25 text-white' : 'bg-red-500 text-white'
                        }`}
                      >
                        {newOrdersCount > 99 ? '99+' : newOrdersCount}
                      </motion.span>
                    )}
                    {active && !newOrdersCount && <ChevronRight size={14} className="text-white/70" />}
                  </Link>
                )
              })}
            </nav>

            {/* User footer */}
            <div className="p-3 border-t border-slate-100 dark:border-slate-800/60">
              <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 mb-2">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-forest-600 to-forest-800 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">
                  {(user?.first_name?.[0] || user?.email?.[0] || 'A').toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{user?.first_name || 'Admin'}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 truncate">{user?.email}</p>
                </div>
              </div>
              <button onClick={() => { logout(); navigate('/') }}
                className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-500 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-colors">
                <LogOut size={15} /> Sair
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Overlay mobile */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-30" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Main */}
      <div className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'ml-0'}`}>
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white/80 dark:bg-[#0d1612]/80 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800/60 h-16 flex items-center px-4 sm:px-6 gap-4">
          <button onClick={() => setSidebarOpen(v => !v)}
            className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              {navItems.find(i => isActive(i))?.label || 'Admin'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button onClick={toggle}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link to="/" target="_blank"
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-forest-50 dark:bg-forest-900/30 text-forest-700 dark:text-forest-400 text-sm font-medium hover:bg-forest-100 dark:hover:bg-forest-900/50 transition-colors">
              <Leaf size={15} /> Ver Site
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 sm:p-6 overflow-auto" style={{ paddingBottom: '90px' }}>
          <Outlet />
        </main>
      </div>

      {/* ── Bottom bar — admin mobile only ── */}
      <AdminBottomBar navItems={navItems} isActive={isActive} newOrdersCount={newOrdersCount} />
    </div>
  )
}

function AdminBottomBar({ navItems, isActive, newOrdersCount }) {
  return (
    <nav className="bottom-nav" style={{
      position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 50,
      alignItems: 'center', justifyContent: 'space-around',
      padding: '8px',
      paddingBottom: 'max(8px, env(safe-area-inset-bottom))',
      background: 'var(--surface-card, #fff)',
      borderTop: '1px solid var(--border, #e5e7eb)',
      boxShadow: '0 -4px 24px rgba(26,60,31,0.10)',
    }}>
      {navItems.map(item => {
        const active = isActive(item)
        const Icon = item.icon
        const showBadge = item.to === '/admin/pedidos' && newOrdersCount > 0
        return (
          <Link key={item.to} to={item.to} style={{ textDecoration: 'none', minWidth: 52, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '4px 8px', borderRadius: 12, position: 'relative' }}>
            <div style={{ position: 'relative' }}>
              <Icon size={20} style={{ color: active ? 'var(--nat-bright, #4a9e56)' : 'var(--text-light, #6b9070)', display: 'block' }} />
              {showBadge && (
                <span style={{ position: 'absolute', top: -4, right: -6, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 9, background: '#ef4444', color: '#fff', fontSize: 9, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {newOrdersCount > 99 ? '99+' : newOrdersCount}
                </span>
              )}
            </div>
            <span style={{ fontSize: 10, fontWeight: active ? 600 : 500, color: active ? 'var(--nat-bright, #4a9e56)' : 'var(--text-light, #6b9070)' }}>
              {item.label}
            </span>
          </Link>
        )
      })}
    </nav>
  )
}

export default function AdminLayout() {
  return (
    <NewOrdersProvider>
      <AdminLayoutInner />
    </NewOrdersProvider>
  )
}
