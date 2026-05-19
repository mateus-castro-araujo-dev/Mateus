import { motion } from 'framer-motion'
import { ShoppingCart, Star, Heart, Eye } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useFavorites } from '../../context/FavoritesContext'
import { imageUrl } from '../../utils/image'

const BG_GRADIENTS = [
  'linear-gradient(135deg, #c8e6c9, #e8f5e9)',
  'linear-gradient(135deg, #dcedc8, #f1f8e9)',
  'linear-gradient(135deg, #b2dfdb, #e0f2f1)',
  'linear-gradient(135deg, #d4e6b5, #ecf4de)',
  'linear-gradient(135deg, #c5e1a5, #dcedc8)',
  'linear-gradient(135deg, #a5d6a7, #c8e6c9)',
]

export default function ProductCard({ product, index = 0 }) {
  const { addToCart, loading } = useCart()
  const { toggle, isFavorite } = useFavorites()
  const liked = isFavorite(product.id)

  const price = parseFloat(product.active_price || product.price)
  const originalPrice = parseFloat(product.price)
  const hasDiscount = product.promotional_price && product.discount_percent > 0
  const imgBg = BG_GRADIENTS[index % BG_GRADIENTS.length]

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.5, delay: Math.min(index * 0.07, 0.35) }}
      className="card group overflow-hidden flex flex-col hover:-translate-y-1"
    >
      {/* Image */}
      <div className="relative overflow-hidden aspect-square" style={{ background: imgBg }}>
        <Link to={`/produto/${product.slug}`}>
          <img
            src={imageUrl(product.image)}
            alt={product.name}
            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700"
            onError={(e) => { e.target.style.display = 'none' }}
          />
        </Link>

        <div className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(circle at center, transparent 40%, rgba(255,255,255,0.3))' }} />

        {/* Badges */}
        <div className="absolute top-2 left-2 flex flex-col gap-1">
          {hasDiscount && (
            <span className="badge text-white font-bold text-[10px]" style={{ background: '#e53e3e' }}>-{product.discount_percent}%</span>
          )}
          {product.is_bestseller && (
            <span className="badge text-white text-[10px]" style={{ background: 'var(--nat-forest)' }}>+ Vendido</span>
          )}
          {product.is_featured && !product.is_bestseller && (
            <span className="badge text-white text-[10px]" style={{ background: 'var(--nat-mid)' }}>Destaque</span>
          )}
          {product.stock === 0 && (
            <span className="badge bg-gray-500 text-white text-[10px]">Esgotado</span>
          )}
        </div>

        {/* Quick actions — sempre visíveis no mobile, hover no desktop */}
        <div className="absolute top-2 right-2 flex flex-col gap-1.5
          opacity-100 md:opacity-0 md:translate-x-3
          md:group-hover:opacity-100 md:group-hover:translate-x-0
          transition-all duration-300">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => toggle(product)}
            className="p-1.5 rounded-xl shadow-sm backdrop-blur-sm transition-colors"
            style={{ background: liked ? '#e53e3e' : 'rgba(255,255,255,0.9)', color: liked ? '#fff' : 'var(--text-mid)' }}
          >
            <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
          </motion.button>
          <Link to={`/produto/${product.slug}`}>
            <motion.div
              whileTap={{ scale: 0.9 }}
              className="p-1.5 rounded-xl shadow-sm backdrop-blur-sm cursor-pointer"
              style={{ background: 'rgba(255,255,255,0.9)', color: 'var(--text-mid)' }}
            >
              <Eye size={14} />
            </motion.div>
          </Link>
        </div>
      </div>

      {/* Content */}
      <div className="p-3 sm:p-4 flex flex-col flex-1">
        <p className="text-[10px] font-medium tracking-widest uppercase mb-0.5" style={{ color: 'var(--text-light)' }}>
          {product.category_name}
        </p>
        <Link to={`/produto/${product.slug}`} style={{ textDecoration: 'none' }}>
          <h3 className="font-display text-sm sm:text-base line-clamp-2 mb-2 transition-colors leading-snug hover:opacity-80"
            style={{ color: 'var(--heading)' }}>
            {product.name}
          </h3>
        </Link>

        {product.avg_rating > 0 && (
          <div className="flex items-center gap-1 mb-2">
            <div className="flex">
              {[1,2,3,4,5].map(s => (
                <Star key={s} size={10}
                  className={s <= Math.round(product.avg_rating) ? 'fill-current' : ''}
                  style={{ color: s <= Math.round(product.avg_rating) ? '#f6ad55' : 'var(--nat-light)' }}
                />
              ))}
            </div>
            <span className="text-[10px]" style={{ color: 'var(--text-light)' }}>({product.review_count})</span>
          </div>
        )}

        <div className="mt-auto pt-2 sm:pt-3 flex items-end justify-between gap-2"
          style={{ borderTop: '1px solid var(--border)' }}>
          <div>
            <p className="font-display text-base sm:text-lg font-bold leading-tight" style={{ color: 'var(--heading)' }}>
              R$ {price.toFixed(2).replace('.', ',')}
            </p>
            {hasDiscount && (
              <p className="text-[11px] line-through" style={{ color: 'var(--text-light)' }}>
                R$ {originalPrice.toFixed(2).replace('.', ',')}
              </p>
            )}
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => addToCart(product.id)}
            disabled={loading || product.stock === 0}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0"
            style={{
              background: product.stock === 0 ? 'var(--nat-pale)' : 'var(--nat-forest)',
              color: product.stock === 0 ? 'var(--text-light)' : '#fff',
              cursor: product.stock === 0 ? 'not-allowed' : 'pointer',
            }}
            title="Adicionar à cesta"
          >
            <ShoppingCart size={14} />
          </motion.button>
        </div>
      </div>
    </motion.div>
  )
}
