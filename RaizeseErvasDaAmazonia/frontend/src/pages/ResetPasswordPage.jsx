import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Eye, EyeOff, Loader2, CheckCircle2, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const passwordRules = [
  { label: 'Mínimo 8 caracteres', test: v => v.length >= 8 },
  { label: 'Letra maiúscula',      test: v => /[A-Z]/.test(v) },
  { label: 'Letra minúscula',      test: v => /[a-z]/.test(v) },
  { label: 'Número',               test: v => /\d/.test(v) },
]

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { resetPassword } = useAuth()
  const uid = searchParams.get('uid') || ''
  const token = searchParams.get('token') || ''

  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [showPass2, setShowPass2] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(false)

  const passwordsMatch = password && passwordConfirm && password === passwordConfirm
  const rulesPass = passwordRules.every(r => r.test(password))
  const linkInvalid = !uid || !token

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!rulesPass) { setError('A senha não atende os requisitos de segurança.'); return }
    if (!passwordsMatch) { setError('As senhas não coincidem.'); return }
    setLoading(true)
    try {
      await resetPassword({ uid, token, password, password_confirm: passwordConfirm })
      setDone(true)
      setTimeout(() => navigate('/login'), 2500)
    } catch (err) {
      const data = err.response?.data
      const msg = (data && (data.error || Object.values(data).flat()[0])) || 'Não foi possível redefinir a senha. O link pode ter expirado.'
      setError(msg)
    } finally { setLoading(false) }
  }

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--surface)' }}>
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center"
        style={{ background: 'var(--nat-forest)' }}>
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 text-center px-14">
          <img src="/logo.png" alt="Logo" className="h-24 w-24 object-contain mx-auto mb-8 drop-shadow-2xl" />
          <h1 className="font-display text-4xl text-white mb-4">Nova senha</h1>
          <p className="text-sm leading-relaxed max-w-xs mx-auto" style={{ color: 'var(--nat-light)' }}>
            Escolha uma senha forte. Ela é criptografada antes de ser armazenada.
          </p>
        </motion.div>
      </div>

      <div className="flex-1 flex items-center justify-center px-6 py-16">
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md">
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
            <span className="font-display text-xl" style={{ color: 'var(--heading)' }}>Raízes e Ervas</span>
          </div>

          <div className="label-tag mb-6">🔐 Definir nova senha</div>
          <h2 className="font-display text-3xl mb-2" style={{ color: 'var(--heading)' }}>Crie uma nova senha</h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-light)' }}>
            Use uma combinação forte que você ainda não tenha usado.
          </p>

          {linkInvalid ? (
            <div className="p-4 rounded-xl text-sm border border-red-200 bg-red-50 text-red-600">
              Link inválido. Solicite um novo email em{' '}
              <Link to="/esqueci-senha" className="underline font-medium">Esqueci a senha</Link>.
            </div>
          ) : done ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="p-5 rounded-xl text-sm"
              style={{ background: 'var(--nat-pale)', color: 'var(--heading)', border: '1px solid var(--border)' }}>
              <ShieldCheck size={22} className="mb-3" style={{ color: 'var(--nat-bright)' }} />
              <p className="font-medium mb-1">Senha redefinida com sucesso!</p>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-mid)' }}>
                Redirecionando para o login...
              </p>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>Nova senha</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} required autoComplete="new-password"
                    value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="Sua nova senha" className="input-field pr-12" />
                  <button type="button" onClick={() => setShowPass(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5"
                    style={{ color: 'var(--text-light)' }}>
                    {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {password && (
                  <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                    {passwordRules.map(rule => (
                      <div key={rule.label} className="flex items-center gap-1.5 text-xs transition-colors"
                        style={{ color: rule.test(password) ? 'var(--nat-bright)' : 'var(--text-light)' }}>
                        <CheckCircle2 size={12} /> {rule.label}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>Repetir senha</label>
                <div className="relative">
                  <input type={showPass2 ? 'text' : 'password'} required autoComplete="new-password"
                    value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)}
                    placeholder="Digite a senha novamente" className="input-field pr-12" />
                  <button type="button" onClick={() => setShowPass2(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5"
                    style={{ color: 'var(--text-light)' }}>
                    {showPass2 ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {passwordConfirm && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs"
                    style={{ color: passwordsMatch ? 'var(--nat-bright)' : '#dc2626' }}>
                    <CheckCircle2 size={12} /> {passwordsMatch ? 'As senhas coincidem' : 'As senhas não coincidem'}
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3 rounded-xl text-sm text-red-600 border border-red-200 bg-red-50">
                  {error}
                </div>
              )}

              <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={loading || !rulesPass || !passwordsMatch}
                className="btn-primary w-full justify-center py-3.5 text-base">
                {loading ? <Loader2 size={19} className="animate-spin" /> : null}
                {loading ? 'Salvando...' : 'Redefinir senha'}
              </motion.button>
            </form>
          )}

          <div className="mt-8 pt-6 text-center" style={{ borderTop: '1px solid var(--border)' }}>
            <p className="text-xs" style={{ color: 'var(--text-light)' }}>
              <Link to="/login" className="font-medium hover:underline" style={{ color: 'var(--nat-bright)' }}>
                Voltar para o login
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
