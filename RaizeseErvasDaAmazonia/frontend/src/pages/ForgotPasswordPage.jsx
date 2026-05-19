import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, Mail, ArrowLeft, Leaf, CheckCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const { forgotPassword } = useAuth()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await forgotPassword(email)
      setSent(true)
    } catch (err) {
      setError(err.response?.data?.detail || 'Não foi possível processar. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#0a0f0d] flex">
      {/* Left decoration */}
      <div className="hidden lg:flex lg:w-1/2 bg-amazon-gradient relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-leaf-pattern opacity-20" />
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 text-center px-12"
        >
          <img src="/logo.png" alt="Logo" className="h-28 w-28 object-contain mx-auto mb-8 drop-shadow-2xl" />
          <h1 className="font-display text-4xl font-bold text-white mb-4">Recuperar acesso</h1>
          <p className="text-forest-200 text-lg leading-relaxed max-w-sm mx-auto">
            Enviaremos um link seguro para você criar uma nova senha.
          </p>
        </motion.div>
        <motion.div
          animate={{ y: [0, -20, 0], rotate: [0, 10, 0] }}
          transition={{ duration: 5, repeat: Infinity }}
          className="absolute bottom-20 left-16 opacity-30"
        >
          <Leaf size={60} className="text-white" />
        </motion.div>
      </div>

      {/* Right — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img src="/logo.png" alt="Logo" className="h-10 w-10 object-contain" />
            <span className="font-display text-xl font-bold text-forest-900 dark:text-slate-100">Raízes e Ervas</span>
          </div>

          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 dark:text-slate-400 hover:text-forest-700 dark:hover:text-forest-400 mb-8 transition-colors"
          >
            <ArrowLeft size={14} /> Voltar para o login
          </Link>

          {sent ? (
            /* ── Sucesso ── */
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-forest-100 dark:bg-forest-900/30 mx-auto mb-6">
                <CheckCircle size={32} className="text-forest-600 dark:text-forest-400" />
              </div>
              <h2 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-3 text-center">
                Email enviado!
              </h2>
              <p className="text-gray-500 dark:text-slate-400 text-center text-sm leading-relaxed mb-6">
                Se o email <strong className="text-gray-700 dark:text-slate-300">{email}</strong> estiver
                cadastrado, você receberá um link para redefinir sua senha em instantes.
                Verifique também a pasta de spam.
              </p>
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-400 text-center">
                O link expira em 24 horas.
              </div>
              <div className="mt-8 text-center">
                <Link to="/login" className="btn-primary px-6 py-2.5 text-sm">
                  Voltar para o login
                </Link>
              </div>
            </motion.div>
          ) : (
            /* ── Formulário ── */
            <>
              <h2 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-2">
                Esqueceu a senha?
              </h2>
              <p className="text-gray-500 dark:text-slate-400 mb-8">
                Digite o email da sua conta e enviaremos um link para criar uma nova senha.
              </p>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="seu@email.com"
                      className="input-field pl-11"
                    />
                  </div>
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400"
                  >
                    {error}
                  </motion.div>
                )}

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.97 }}
                  disabled={loading || !email}
                  className="btn-primary w-full justify-center py-3.5 text-base disabled:opacity-60"
                >
                  {loading ? <Loader2 size={20} className="animate-spin" /> : <Mail size={20} />}
                  {loading ? 'Enviando...' : 'Enviar link de recuperação'}
                </motion.button>
              </form>

              <div className="mt-8 pt-6 border-t border-gray-100 dark:border-slate-800 text-center">
                <p className="text-sm text-gray-500 dark:text-slate-400">
                  Lembrou a senha?{' '}
                  <Link to="/login" className="text-forest-700 dark:text-forest-400 font-medium hover:underline">
                    Fazer login
                  </Link>
                </p>
              </div>
            </>
          )}
        </motion.div>
      </div>
    </div>
  )
}
