import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authAPI } from '../services/api'
import toast from 'react-hot-toast'

const AuthContext = createContext()

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async () => {
    const token = localStorage.getItem('access_token')
    if (!token) { setLoading(false); return }
    try {
      const { data } = await authAPI.profile()
      setUser(data)
    } catch {
      localStorage.removeItem('access_token')
      localStorage.removeItem('refresh_token')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadProfile() }, [loadProfile])

  const login = async (email, password) => {
    const { data } = await authAPI.login({ email, password })
    localStorage.setItem('access_token', data.access)
    localStorage.setItem('refresh_token', data.refresh)
    setUser(data.user)
    toast.success(`Bem-vindo, ${data.user.first_name || data.user.email}!`)
    return data.user
  }

  const register = async (formData) => {
    const { data } = await authAPI.register(formData)
    toast.success('Conta criada! Faça login para continuar.')
    return data
  }

  const logout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    setUser(null)
    toast.success('Até logo!')
  }

  const updateProfile = async (formData) => {
    const { data } = await authAPI.updateProfile(formData)
    setUser(data)
    toast.success('Perfil atualizado!')
    return data
  }

  const forgotPassword = async (email) => {
    const { data } = await authAPI.forgotPassword(email)
    return data
  }

  const resetPassword = async (payload) => {
    const { data } = await authAPI.resetPassword(payload)
    return data
  }

  const changePassword = async (payload) => {
    const { data } = await authAPI.changePassword(payload)
    toast.success('Senha alterada com sucesso!')
    return data
  }

  return (
    <AuthContext.Provider value={{
      user, loading, login, register, logout, updateProfile,
      forgotPassword, resetPassword, changePassword,
      isAdmin: user?.is_staff || user?.is_admin_user
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
