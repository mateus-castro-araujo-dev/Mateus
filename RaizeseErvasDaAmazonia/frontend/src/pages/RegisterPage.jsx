import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Loader2, CheckCircle2, Leaf, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const passwordRules = [
  { label: 'Mínimo 8 caracteres', test: v => v.length >= 8 },
  { label: 'Letra maiúscula',      test: v => /[A-Z]/.test(v) },
  { label: 'Letra minúscula',      test: v => /[a-z]/.test(v) },
  { label: 'Número',               test: v => /\d/.test(v) },
]

export default function RegisterPage() {
  const [form, setForm] = useState({ first_name:'', last_name:'', email:'', username:'', phone:'', cpf:'', password:'', password_confirm:'' })
  const [showPass, setShowPass] = useState(false)
  const [showPass2, setShowPass2] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { register } = useAuth()
  const navigate = useNavigate()

  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }))
  const passwordsMatch = form.password && form.password_confirm && form.password === form.password_confirm

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!passwordRules.every(r => r.test(form.password))) { setError('Senha não atende os requisitos de segurança'); return }
    if (form.password !== form.password_confirm) { setError('As senhas não coincidem'); return }
    setLoading(true)
    try {
      await register({ ...form, username: form.email.split('@')[0] + Date.now() })
      navigate('/login')
    } catch (err) {
      const data = err.response?.data
      if (data) { const msgs = Object.values(data).flat(); setError(msgs[0] || 'Erro ao criar conta') }
      else setError('Erro ao criar conta')
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--surface)' }}>

      {/* ── Painel esquerdo decorativo ── */}
      <div className="hidden lg:flex lg:w-5/12 relative overflow-hidden flex-col items-center justify-center"
        style={{ background: 'linear-gradient(160deg, #0d2b0f 0%, #1a4a1e 45%, #1f5a24 100%)' }}>

        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(ellipse at 70% 25%, rgba(74,158,86,0.35) 0%, transparent 60%), radial-gradient(ellipse at 15% 85%, rgba(125,191,106,0.18) 0%, transparent 50%)'
        }} />
        <div className="absolute rounded-full" style={{ width:380, height:380, border:'1px solid rgba(255,255,255,0.04)', top:'50%', left:'50%', transform:'translate(-50%,-50%)' }} />
        <div className="absolute rounded-full" style={{ width:540, height:540, border:'1px solid rgba(255,255,255,0.025)', top:'50%', left:'50%', transform:'translate(-50%,-50%)' }} />

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
          className="relative z-10 flex flex-col items-center text-center px-12">

          {/* Logo grande */}
          <div className="mb-8 relative">
            <div className="absolute inset-0 rounded-full blur-2xl" style={{ background: 'rgba(74,158,86,0.3)', transform: 'scale(1.15)' }} />
            <img src="/logo.png" alt="Raízes e Ervas da Amazônia"
              className="relative h-48 w-48 object-contain drop-shadow-2xl" />
          </div>

          <h2 className="font-display text-4xl font-bold text-white mb-3 leading-tight">
            Crie sua conta
          </h2>
          <p className="text-sm leading-relaxed mb-8" style={{ color: 'rgba(168,216,174,0.85)', maxWidth: 260 }}>
            Junte-se a milhares de famílias que confiam na qualidade dos produtos naturais da Amazônia.
          </p>

          {/* Selos */}
          <div className="flex flex-col gap-2.5 w-full max-w-xs">
            {[
              { icon: <Leaf size={15} />, text: 'Produtos 100% naturais e qualificados' },
              { icon: <ShieldCheck size={15} />, text: 'Seus dados criptografados pela LGPD' },
            ].map(s => (
              <div key={s.text} className="flex items-center gap-3 px-4 py-2.5 rounded-xl"
                style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}>
                <span style={{ color: 'rgba(168,216,174,0.9)' }}>{s.icon}</span>
                <span className="text-sm" style={{ color: 'rgba(200,230,200,0.9)' }}>{s.text}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div animate={{ rotate: 360 }} transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
          className="absolute -bottom-24 -right-24 w-64 h-64 rounded-full"
          style={{ border: '2px solid rgba(255,255,255,0.05)' }} />
      </div>

      {/* ── Painel direito — formulário ── */}
      <div className="flex-1 flex items-center justify-center px-6 py-10 overflow-y-auto">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
          className="w-full max-w-lg">

          {/* Mobile: logo */}
          <div className="flex flex-col items-center gap-3 mb-7 lg:hidden">
            <img src="/logo.png" alt="Logo" className="h-24 w-24 object-contain drop-shadow-lg" />
            <span className="font-display text-xl font-bold" style={{ color: 'var(--heading)' }}>Raízes e Ervas da Amazônia</span>
          </div>

          {/* Cabeçalho */}
          <div className="mb-7">
            <span className="inline-block text-xs font-semibold tracking-widest uppercase px-3 py-1 rounded-full mb-4"
              style={{ background: 'var(--nat-pale)', color: 'var(--nat-bright)' }}>
              🌱 Bem-vindo à família
            </span>
            <h2 className="font-display text-4xl font-bold mb-2 leading-tight" style={{ color: 'var(--heading)' }}>
              Criar conta grátis
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-light)' }}>
              Já tem conta?{' '}
              <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--nat-bright)' }}>
                Fazer login
              </Link>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Nome e Sobrenome */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>Nome</label>
                <input className="input-field" placeholder="João" value={form.first_name} onChange={set('first_name')} required />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>Sobrenome</label>
                <input className="input-field" placeholder="Silva" value={form.last_name} onChange={set('last_name')} required />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>Endereço de email</label>
              <input type="email" className="input-field" placeholder="seu@email.com"
                value={form.email} onChange={set('email')} required autoComplete="email" />
            </div>

            {/* Telefone e CPF */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>
                  Telefone
                  <span className="inline-flex items-center gap-1 ml-1.5 text-xs font-normal opacity-55"><ShieldCheck size={11} /> criptografado</span>
                </label>
                <input className="input-field" placeholder="(99) 99999-9999" value={form.phone} onChange={set('phone')} />
              </div>
              <div>
                <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>
                  CPF
                  <span className="inline-flex items-center gap-1 ml-1.5 text-xs font-normal opacity-55"><ShieldCheck size={11} /> criptografado</span>
                </label>
                <input className="input-field" placeholder="000.000.000-00" value={form.cpf} onChange={set('cpf')} />
              </div>
            </div>

            {/* Senha */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>Criar senha</label>
              <div className="relative">
                <input type={showPass ? 'text' : 'password'} className="input-field pr-12"
                  placeholder="Mínimo 8 caracteres" value={form.password} onChange={set('password')}
                  required autoComplete="new-password" />
                <button type="button" onClick={() => setShowPass(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors"
                  style={{ color: 'var(--text-light)' }}>
                  {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {form.password && (
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                  {passwordRules.map(rule => (
                    <div key={rule.label} className="flex items-center gap-1.5 text-xs transition-colors"
                      style={{ color: rule.test(form.password) ? 'var(--nat-bright)' : 'var(--text-light)' }}>
                      <CheckCircle2 size={12} /> {rule.label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Repetir senha */}
            <div>
              <label className="block text-sm font-semibold mb-1.5" style={{ color: 'var(--text-mid)' }}>Confirmar senha</label>
              <div className="relative">
                <input type={showPass2 ? 'text' : 'password'} className="input-field pr-12"
                  placeholder="Digite a senha novamente" value={form.password_confirm} onChange={set('password_confirm')}
                  required autoComplete="new-password" />
                <button type="button" onClick={() => setShowPass2(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors"
                  style={{ color: 'var(--text-light)' }}>
                  {showPass2 ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {form.password_confirm && (
                <div className="mt-2 flex items-center gap-1.5 text-xs transition-colors"
                  style={{ color: passwordsMatch ? 'var(--nat-bright)' : '#dc2626' }}>
                  <CheckCircle2 size={12} />
                  {passwordsMatch ? 'As senhas coincidem' : 'As senhas não coincidem'}
                </div>
              )}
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
              {loading ? 'Criando conta...' : 'Criar Conta Grátis'}
            </motion.button>
          </form>

          <div className="mt-6 flex items-center justify-center gap-2">
            <ShieldCheck size={13} style={{ color: 'var(--nat-bright)' }} />
            <p className="text-xs" style={{ color: 'var(--text-light)' }}>
              Dados protegidos por criptografia conforme a LGPD
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
