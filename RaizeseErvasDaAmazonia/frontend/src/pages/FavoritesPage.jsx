import { motion } from 'framer-motion'
import { Heart } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useFavorites } from '../context/FavoritesContext'
import ProductCard from '../components/ui/ProductCard'

export default function FavoritesPage() {
  const { favorites } = useFavorites()

  return (
    <div className="min-h-screen pt-24" style={{ background: 'var(--surface)' }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: 'var(--nat-pale)' }}>
            <Heart size={20} style={{ color: '#e53e3e' }} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--heading)' }}>Favoritos</h1>
            <p className="text-sm" style={{ color: 'var(--text-light)' }}>
              {favorites.length} {favorites.length === 1 ? 'produto salvo' : 'produtos salvos'}
            </p>
          </div>
        </div>

        {favorites.length === 0 ? (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="text-center py-20">
            <Heart size={48} className="mx-auto mb-4 opacity-20" style={{ color: 'var(--text-light)' }} />
            <p className="font-medium mb-1" style={{ color: 'var(--text)' }}>Nenhum favorito ainda</p>
            <p className="text-sm mb-6" style={{ color: 'var(--text-light)' }}>
              Toque no coração de qualquer produto para salvá-lo aqui.
            </p>
            <Link to="/produtos" className="btn-primary inline-flex">Explorar produtos</Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
            {favorites.map((product, i) => (
              <ProductCard key={product.id} product={product} index={i} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
