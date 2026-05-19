import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Sun, Moon, Menu, X, User, LogOut, Settings, Package, ChevronDown, Heart } from 'lucide-react'
import { ShoppingCart } from '@phosphor-icons/react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { useCart } from '../../context/CartContext'

export default function Navbar() {
  const { dark, toggle } = useTheme()
  const { user, logout, isAdmin } = useAuth()
  const { cart } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  useEffect(() => { setMenuOpen(false) }, [location])

  const navLinks = [
    { to: '/',        label: 'Início' },
    { to: '/produtos', label: 'Loja' },
  ]

  return (
    <motion.nav
      initial={{ y: -80 }} animate={{ y: 0 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 glass ${scrolled ? 'shadow-glass py-2' : 'py-3'}`}
    >
      <div className="max-w-7xl mx-auto px-6 sm:px-8 flex items-center justify-between">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 group flex-shrink-0">
          <img src="/logo.png" alt="Raízes e Ervas da Amazônia"
            className="h-11 w-11 object-contain drop-shadow-sm group-hover:scale-105 transition-transform" />
          <div className="hidden sm:block">
            <p className="font-display text-base font-bold leading-tight" style={{ color: 'var(--heading)' }}>
              Raízes <span className="italic" style={{ color: 'var(--nat-bright)' }}>&</span> Ervas
            </p>
            <p className="text-[10px] tracking-[0.18em] uppercase font-body" style={{ color: 'var(--text-light)' }}>
              da Amazônia
            </p>
          </div>
        </Link>

        {/* Desktop links */}
        <ul className="hidden md:flex items-center gap-1 list-none">
          {navLinks.map(l => (
            <li key={l.to}>
              <Link to={l.to}
                className="px-4 py-2 rounded-full font-body font-medium text-sm transition-all duration-200"
                style={{
                  color: location.pathname === l.to ? 'var(--heading)' : 'var(--text-mid)',
                  background: location.pathname === l.to ? 'var(--nat-pale)' : 'transparent',
                  fontWeight: location.pathname === l.to ? 600 : 400,
                }}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Theme toggle */}
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={toggle}
            className="p-2.5 rounded-full transition-colors"
            style={{ background: 'var(--nat-pale)', color: 'var(--nat-bright)' }}
            title="Alternar tema"
          >
            <AnimatePresence mode="wait">
              <motion.div key={dark ? 'sun' : 'moon'}
                initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}
              >
                {dark ? <Sun size={16} /> : <Moon size={16} />}
              </motion.div>
            </AnimatePresence>
          </motion.button>

          {/* Cart */}
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => navigate('/carrinho')}
            className="relative p-2.5 rounded-full transition-colors flex items-center gap-1.5 text-sm font-body font-medium"
            style={{ background: 'var(--nat-pale)', color: 'var(--text-mid)' }}
          >
            <ShoppingCart size={18} weight="duotone" />
            <span className="hidden sm:inline">Cesta</span>
            {cart.item_count > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}
                className="absolute -top-1 -right-1 text-white text-[10px] w-[18px] h-[18px] rounded-full flex items-center justify-center font-bold"
                style={{ background: 'var(--nat-bright)' }}>
                {cart.item_count}
              </motion.span>
            )}
          </motion.button>

          {/* User */}
          {user ? (
            <div className="relative">
              <button onClick={() => setUserMenuOpen(v => !v)}
                className="flex items-center gap-2 px-3 py-2 rounded-full transition-colors"
                style={{ background: 'var(--nat-pale)', color: 'var(--text-mid)' }}
              >
                <div className="w-7 h-7 rounded-full text-white text-xs flex items-center justify-center font-bold"
                  style={{ background: 'var(--nat-forest)' }}>
                  {(user.first_name?.[0] || user.email[0]).toUpperCase()}
                </div>
                <span className="hidden sm:block text-sm font-medium max-w-24 truncate" style={{ color: 'var(--text-mid)' }}>
                  {user.first_name || user.email.split('@')[0]}
                </span>
                <ChevronDown size={13} style={{ color: 'var(--text-light)' }} />
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }} transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-52 rounded-2xl py-2 z-50 shadow-nat"
                    style={{ background: 'var(--surface-card)', border: '1px solid var(--border)' }}
                    onMouseLeave={() => setUserMenuOpen(false)}
                  >
                    <div className="px-4 py-2 mb-1" style={{ borderBottom: '1px solid var(--border)' }}>
                      <p className="text-xs" style={{ color: 'var(--text-light)' }}>Conectado como</p>
                      <p className="text-sm font-medium truncate" style={{ color: 'var(--text)' }}>{user.email}</p>
                    </div>
                    {[
                      { to: '/minha-conta',  icon: <User size={14} />,    label: 'Minha Conta' },
                      { to: '/meus-pedidos', icon: <Package size={14} />, label: 'Meus Pedidos' },
                      { to: '/favoritos',    icon: <Heart size={14} />,   label: 'Favoritos' },
                    ].map(item => (
                      <Link key={item.to} to={item.to} onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors"
                        style={{ color: 'var(--text-mid)', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        {item.icon} {item.label}
                      </Link>
                    ))}
                    {isAdmin && (
                      <Link to="/admin" onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors"
                        style={{ color: 'var(--nat-bright)', textDecoration: 'none' }}
                        onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <Settings size={14} /> Painel Admin
                      </Link>
                    )}
                    <hr style={{ borderColor: 'var(--border)', margin: '4px 0' }} />
                    <button onClick={() => { logout(); setUserMenuOpen(false) }}
                      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 transition-colors"
                      onMouseEnter={e => e.currentTarget.style.background = '#fff1f2'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <LogOut size={14} /> Sair
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link to="/login" className="btn-primary text-sm py-2 px-5">Entrar</Link>
          )}

          {/* Mobile toggle */}
          <button className="md:hidden p-2.5 rounded-full transition-colors"
            style={{ color: 'var(--nat-bright)', background: 'var(--nat-pale)' }}
            onClick={() => setMenuOpen(v => !v)}
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} className="md:hidden overflow-hidden"
            style={{ borderTop: '1px solid var(--border)' }}
          >
            <div className="px-6 py-3 flex flex-col gap-1" style={{ background: 'var(--surface)' }}>
              {navLinks.map(l => (
                <Link key={l.to} to={l.to}
                  className="px-4 py-3 rounded-xl font-body font-medium text-sm transition-colors"
                  style={{ color: 'var(--text-mid)', textDecoration: 'none' }}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  )
}
