import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { cartAPI } from '../services/api'
import toast from 'react-hot-toast'

const CartContext = createContext()

export function CartProvider({ children }) {
  const [cart, setCart] = useState({ items: [], total: 0, item_count: 0 })
  const [loading, setLoading] = useState(false)

  const fetchCart = useCallback(async () => {
    try {
      const { data } = await cartAPI.get()
      setCart(data)
    } catch { /* silent */ }
  }, [])

  useEffect(() => { fetchCart() }, [fetchCart])

  const addToCart = async (product_id, quantity = 1) => {
    setLoading(true)
    try {
      const { data } = await cartAPI.add(product_id, quantity)
      setCart(data)
      toast.success('Adicionado ao carrinho!', {
        icon: '🌿',
        style: { background: '#1a6b1c', color: '#fff' },
      })
    } catch (e) {
      toast.error('Erro ao adicionar produto')
    } finally {
      setLoading(false)
    }
  }

  const updateItem = async (item_id, quantity) => {
    try {
      const { data } = await cartAPI.update(item_id, quantity)
      setCart(data)
    } catch { toast.error('Erro ao atualizar') }
  }

  const removeItem = async (item_id) => {
    try {
      const { data } = await cartAPI.remove(item_id)
      setCart(data)
      toast.success('Item removido')
    } catch { toast.error('Erro ao remover') }
  }

  const clearCart = async () => {
    try {
      const { data } = await cartAPI.clear()
      setCart(data)
    } catch { /* silent */ }
  }

  return (
    <CartContext.Provider value={{ cart, loading, addToCart, updateItem, removeItem, clearCart, fetchCart }}>
      {children}
    </CartContext.Provider>
  )
}

export const useCart = () => useContext(CartContext)
