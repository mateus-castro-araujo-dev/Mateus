import { createContext, useContext, useState, useCallback } from 'react'

const FavoritesContext = createContext()

const STORAGE_KEY = 'raizes_favorites'

function load() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [] } catch { return [] }
}

export function FavoritesProvider({ children }) {
  const [favorites, setFavorites] = useState(load)

  const toggle = useCallback((product) => {
    setFavorites(prev => {
      const exists = prev.some(p => p.id === product.id)
      const next = exists ? prev.filter(p => p.id !== product.id) : [...prev, product]
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  const isFavorite = useCallback((id) => favorites.some(p => p.id === id), [favorites])

  return (
    <FavoritesContext.Provider value={{ favorites, toggle, isFavorite }}>
      {children}
    </FavoritesContext.Provider>
  )
}

export function useFavorites() {
  return useContext(FavoritesContext)
}
