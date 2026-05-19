import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Loader2, Leaf, ShieldCheck, Truck, RotateCcw } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const benefits = [
  { icon: <Leaf size={15} />,        text: 'Produtos 100% naturais da Amazônia' },
  { icon: <Truck size={15} />,       text: 'Frete grátis acima de R$ 150' },
  { icon: <ShieldCheck size={15} />, text: 'Pagamento 100% seguro e criptografado' },
  { icon: <RotateCcw size={15} />,   text: 'Devolução garantida em 7 dias' },
]

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = searchParams.get('next') || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(email, password)
      navigate(user.is_staff ? '/admin' : next)
    } catch (err) {
      setError(err.response?.data?.detail || 'Email ou senha incorretos')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--surface)' }}>

      {/* ── Painel esquerdo decorativo ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col items-center justify-center"
        style={{ background: 'linear-gradient(160deg, #0d2b0f 0%, #1a4a1e 45%, #1f5a24 100%)' }}>

        {/* Glows */}
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse at 70% 25%, rgba(74,158,86,0.35) 0%, transparent 60%), radial-gradient(ellipse at 20% 80%, rgba(125,191,106,0.18) 0%, transparent 50%)'
        }} />
        {/* Círculos decorativos */}
        <div className="absolute rounded-full" style={{ width:420, height:420, border:'1px solid rgba(255,255,255,0.04)', top:'50%', left:'50%', transform:'translate(-50%,-50%)' }} />
        <div className="absolute rounded-full" style={{ width:580, height:580, border:'1px solid rgba(255,255,255,0.025)', top:'50%', left:'50%', transform:'translate(-50%,-50%)' }} />

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
          className="relative z-10 flex flex-col items-center text-center px-14">

          {/* Logo grande */}
          <div className="mb-8 relative">
            <div className="absolute inset-0 rounded-full blur-2xl" style={{ background: 'rgba(74,158,86,0.3)', transform: 'scale(1.15)' }} />
            <img src="/logo.png" alt="Raízes e Ervas da Amazônia"
              className="relative h-52 w-52 object-contain drop-shadow-2xl" />
          </div>

          {/* Título */}
          <h1 className="font-display text-4xl font-bold text-white mb-2 leading-tight">
            Bem-vindo de volta
          </h1>
          <p className="text-base mb-10 leading-relaxed" style={{ color: 'rgba(168,216,174,0.85)', maxWidth: 280 }}>
            Acesse sua conta e continue sua jornada pela natureza amazônica.
          </p>

          {/* Benefícios */}
          <div className="flex flex-col gap-3 text-left w-full max-w-xs">
            {benefits.map(b => (
              <div key={b.text} className="flex items-center gap-3">
                <div className="flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center"
                  style={{ background: 'rgba(74,158,86,0.25)', color: '#7dc86a' }}>
                  {b.icon}
                </div>
                <span className="text-sm" style={{ color: 'rgba(200,230,200,0.9)' }}>{b.text}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* ── Painel direito — formulário ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="w-full max-w-md">

          {/* Mobile: logo + nome */}
          <div className="flex flex-col items-center gap-3 mb-8 lg:hidden">
            <img src="/logo.png" alt="Logo" className="h-24 w-24 object-contain drop-shadow-lg" />
            <span className="font-display text-xl font-bold" style={{ color: 'var(--heading)' }}>
              Raízes e Ervas da Amazônia
            </span>
          </div>

          {/* Cabeçalho */}
          <div className="mb-8">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4"
              style={{ background: 'var(--nat-pale)', color: 'var(--nat-bright)' }}>
              <Leaf size={12} /> Área do cliente
            </span>
            <h2 className="font-display text-4xl font-bold mb-2 leading-tight" style={{ color: 'var(--heading)' }}>
              Entrar na sua conta
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-light)' }}>
              Não tem conta?{' '}
              <Link to="/cadastro" className="font-semibold hover:underline" style={{ color: 'var(--nat-bright)' }}>
                Cadastre-se grátis
              </Link>
            </p>
          </div>

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>
                Endereço de email
              </label>
              <input type="email" required autoComplete="email" value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="input-field text-base" />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-sm font-semibold" style={{ color: 'var(--text-mid)' }}>Senha</label>
                <Link to="/esqueci-senha"
                  className="text-xs font-medium hover:underline transition-colors"
                  style={{ color: 'var(--nat-bright)' }}>
                  Esqueci minha senha
                </Link>
              </div>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} required autoComplete="current-password"
                  value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="input-field pr-12 text-base" />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors"
                  style={{ color: 'var(--text-light)' }}>
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="p-3.5 rounded-xl text-sm font-medium text-red-600 border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 dark:text-red-400">
                {error}
              </motion.div>
            )}

            <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={loading}
              className="btn-primary w-full justify-center py-4 text-base font-semibold gap-2 mt-1">
              {loading ? <Loader2 size={19} className="animate-spin" /> : <Leaf size={17} />}
              {loading ? 'Entrando...' : 'Entrar na conta'}
            </motion.button>
          </form>

          <div className="mt-8 pt-6 flex items-center justify-center gap-2"
            style={{ borderTop: '1px solid var(--border)' }}>
            <ShieldCheck size={14} style={{ color: 'var(--nat-bright)' }} />
            <p className="text-xs" style={{ color: 'var(--text-light)' }}>
              Seus dados são protegidos com criptografia de ponta a ponta
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
