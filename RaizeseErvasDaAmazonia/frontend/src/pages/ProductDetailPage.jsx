import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from 'react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ShoppingCart, Star, ArrowLeft, Plus, Minus, Leaf, Shield, Truck, Check } from 'lucide-react'
import { productsAPI } from '../services/api'
import { useCart } from '../context/CartContext'
import { imageUrl } from '../utils/image'

export default function ProductDetailPage() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { addToCart, loading } = useCart()
  const [qty, setQty] = useState(1)
  const [activeImage, setActiveImage] = useState(0)
  const [activeTab, setActiveTab] = useState('desc')

  const { data: product, isLoading } = useQuery(
    ['product', slug], () => productsAPI.detail(slug).then(r => r.data)
  )

  if (isLoading) return (
    <div className="min-h-screen pt-24" style={{ background: 'var(--surface)' }}>
      <div className="max-w-5xl mx-auto px-6 py-12 grid md:grid-cols-2 gap-12">
        <div className="skeleton aspect-square rounded-2xl" />
        <div className="space-y-5">
          <div className="skeleton h-8 rounded w-3/4" />
          <div className="skeleton h-6 rounded w-1/2" />
          <div className="skeleton h-4 rounded" />
          <div className="skeleton h-14 rounded-xl" />
        </div>
      </div>
    </div>
  )
  if (!product) return null

  const images = [product.image, product.image2, product.image3].filter(Boolean)
  const price = parseFloat(product.active_price || product.price)
  const originalPrice = parseFloat(product.price)
  const hasDiscount = product.promotional_price && product.discount_percent > 0

  const tabs = [
    { id: 'desc',     label: 'Descrição' },
    { id: 'benefits', label: 'Benefícios' },
    { id: 'how',      label: 'Como Usar' },
    { id: 'reviews',  label: `Avaliações (${product.reviews?.length || 0})` },
  ]

  return (
    <div className="min-h-screen pt-24" style={{ background: 'var(--surface)' }}>
      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-8">
        <button onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm mb-8 transition-colors"
          style={{ color: 'var(--text-light)' }}
          onMouseEnter={e => e.currentTarget.style.color = 'var(--nat-bright)'}
          onMouseLeave={e => e.currentTarget.style.color = 'var(--text-light)'}
        >
          <ArrowLeft size={15} /> Voltar aos produtos
        </button>

        <div className="grid md:grid-cols-2 gap-12 mb-16">
          {/* Images */}
          <div>
            <motion.div className="aspect-square rounded-2xl overflow-hidden mb-4"
              style={{ background: 'var(--nat-pale)' }} layoutId={`product-${product.id}`}>
              <AnimatePresence mode="wait">
                <motion.img key={activeImage}
                  initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }} src={imageUrl(images[activeImage])} alt={product.name}
                  className="w-full h-full object-cover" onError={e => { e.target.src = '/placeholder.svg' }} />
              </AnimatePresence>
            </motion.div>
            {images.length > 1 && (
              <div className="flex gap-3">
                {images.map((img, i) => (
                  <button key={i} onClick={() => setActiveImage(i)}
                    className="w-20 h-20 rounded-xl overflow-hidden border-2 transition-all"
                    style={{ borderColor: i === activeImage ? 'var(--nat-bright)' : 'transparent', opacity: i === activeImage ? 1 : 0.55 }}>
                    <img src={imageUrl(img)} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <div className="label-tag mb-4">{product.category?.name || 'Produto Natural'}</div>
            <h1 className="font-display text-3xl md:text-4xl mb-4" style={{ color: 'var(--heading)', lineHeight: 1.15 }}>
              {product.name}
            </h1>

            {product.avg_rating && (
              <div className="flex items-center gap-3 mb-5">
                <div className="flex">
                  {[1,2,3,4,5].map(s => (
                    <Star key={s} size={15}
                      style={{ color: s <= Math.round(product.avg_rating) ? '#f6ad55' : 'var(--nat-light)' }}
                      className={s <= Math.round(product.avg_rating) ? 'fill-current' : ''} />
                  ))}
                </div>
                <span className="text-sm" style={{ color: 'var(--text-light)' }}>
                  {product.avg_rating} ({product.reviews?.length} avaliações)
                </span>
              </div>
            )}

            <div className="flex items-end gap-4 mb-6">
              <p className="font-display text-4xl font-bold" style={{ color: 'var(--heading)' }}>
                R$ {price.toFixed(2).replace('.', ',')}
              </p>
              {hasDiscount && (
                <div className="flex flex-col">
                  <span className="text-sm line-through" style={{ color: 'var(--text-light)' }}>
                    R$ {originalPrice.toFixed(2).replace('.', ',')}
                  </span>
                  <span className="text-xs font-bold text-red-500 bg-red-50 dark:bg-red-900/20 px-2 py-0.5 rounded-full">
                    -{product.discount_percent}% OFF
                  </span>
                </div>
              )}
            </div>

            <p className="text-sm leading-relaxed mb-6" style={{ color: 'var(--text-mid)' }}>
              {product.short_description || product.description?.slice(0, 200)}
            </p>

            <div className="flex items-center gap-2 text-sm mb-6"
              style={{ color: product.stock > 0 ? 'var(--nat-bright)' : '#e53e3e' }}>
              <div className="w-2 h-2 rounded-full animate-pulse"
                style={{ background: product.stock > 0 ? 'var(--nat-bright)' : '#e53e3e' }} />
              {product.stock > 10 ? 'Em estoque' : product.stock > 0 ? `Apenas ${product.stock} em estoque!` : 'Esgotado'}
            </div>

            {product.stock > 0 && (
              <div className="flex items-center gap-4 mb-6">
                <div className="flex items-center rounded-full overflow-hidden"
                  style={{ border: '1.5px solid var(--nat-light)' }}>
                  <button onClick={() => setQty(q => Math.max(1, q - 1))}
                    className="p-3 transition-colors" style={{ color: 'var(--text-mid)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Minus size={15} />
                  </button>
                  <span className="w-12 text-center text-sm font-semibold" style={{ color: 'var(--text)' }}>{qty}</span>
                  <button onClick={() => setQty(q => Math.min(product.stock, q + 1))}
                    className="p-3 transition-colors" style={{ color: 'var(--text-mid)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <Plus size={15} />
                  </button>
                </div>
                <motion.button whileTap={{ scale: 0.97 }} onClick={() => addToCart(product.id, qty)} disabled={loading}
                  className="flex-1 btn-primary justify-center text-base py-3.5">
                  <ShoppingCart size={18} /> Adicionar à Cesta
                </motion.button>
              </div>
            )}

            <div className="grid grid-cols-3 gap-3">
              {[
                { icon: Shield, label: 'Pagamento seguro' },
                { icon: Truck,  label: 'Frete grátis +R$150' },
                { icon: Leaf,   label: '100% natural' },
              ].map(({ icon: Icon, label }) => (
                <div key={label} className="flex flex-col items-center text-center p-3 rounded-xl"
                  style={{ background: 'var(--nat-pale)', border: '1px solid var(--border)' }}>
                  <Icon size={17} style={{ color: 'var(--nat-bright)', marginBottom: 4 }} />
                  <span className="text-xs" style={{ color: 'var(--text-mid)' }}>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-8" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {tabs.map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className="px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-px"
                style={{
                  borderColor: activeTab === tab.id ? 'var(--nat-bright)' : 'transparent',
                  color: activeTab === tab.id ? 'var(--nat-bright)' : 'var(--text-light)',
                  fontFamily: 'DM Sans',
                }}>
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={activeTab}
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }} className="mb-16">
            {activeTab === 'desc' && (
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-mid)' }}>{product.description}</p>
            )}
            {activeTab === 'benefits' && (
              <ul className="space-y-3">
                {(product.benefits || '').split('\n').filter(Boolean).map((b, i) => (
                  <li key={i} className="flex items-start gap-3 text-sm" style={{ color: 'var(--text-mid)' }}>
                    <Check size={17} style={{ color: 'var(--nat-bright)', flexShrink: 0, marginTop: 1 }} /> {b}
                  </li>
                ))}
              </ul>
            )}
            {activeTab === 'how' && (
              <p className="text-sm leading-relaxed whitespace-pre-line" style={{ color: 'var(--text-mid)' }}>
                {product.how_to_use || 'Consulte um profissional de saúde para orientações de uso.'}
              </p>
            )}
            {activeTab === 'reviews' && (
              <div className="space-y-4">
                {(product.reviews || []).length === 0 ? (
                  <p className="text-sm" style={{ color: 'var(--text-light)' }}>Nenhuma avaliação ainda. Seja o primeiro!</p>
                ) : (
                  product.reviews.map(r => (
                    <div key={r.id} className="card p-5">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full text-white text-xs flex items-center justify-center font-bold"
                            style={{ background: 'var(--nat-forest)' }}>
                            {r.user_name?.[0]?.toUpperCase() || '?'}
                          </div>
                          <span className="font-medium text-sm" style={{ color: 'var(--text)' }}>{r.user_name}</span>
                        </div>
                        <div className="flex">
                          {[1,2,3,4,5].map(s => (
                            <Star key={s} size={13}
                              style={{ color: s <= r.rating ? '#f6ad55' : 'var(--nat-light)' }}
                              className={s <= r.rating ? 'fill-current' : ''} />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm" style={{ color: 'var(--text-mid)' }}>{r.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
