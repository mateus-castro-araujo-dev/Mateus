import { motion, AnimatePresence } from 'framer-motion'
import { Trash2, Plus, Minus, ShoppingBag, ArrowLeft, ArrowRight, Leaf } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import { imageUrl } from '../utils/image'

export default function CartPage() {
  const { cart, updateItem, removeItem } = useCart()
  const { user } = useAuth()
  const navigate = useNavigate()

  if (cart.items.length === 0) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center" style={{ background: 'var(--surface)' }}>
        <motion.div initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} className="text-center px-6">
          <div className="flex justify-center mb-6 text-forest-300"><Leaf size={72} /></div>
          <h2 className="font-display text-3xl mb-3" style={{ color: 'var(--heading)' }}>Sua cesta está vazia</h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-light)' }}>
            Explore nossos produtos naturais e adicione à cesta
          </p>
          <Link to="/produtos" className="btn-primary">
            <ShoppingBag size={17} /> Explorar Produtos
          </Link>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen pt-24" style={{ background: 'var(--surface)' }}>
      <div className="max-w-5xl mx-auto px-6 sm:px-8 py-10">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate(-1)} className="btn-ghost p-2"><ArrowLeft size={17} /></button>
          <h1 className="font-display text-3xl" style={{ color: 'var(--heading)' }}>Minha Cesta</h1>
          <span className="px-3 py-1 rounded-full text-xs font-medium"
            style={{ background: 'var(--nat-pale)', color: 'var(--nat-bright)' }}>
            {cart.item_count} {cart.item_count === 1 ? 'item' : 'itens'}
          </span>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Items */}
          <div className="lg:col-span-2 space-y-4">
            <AnimatePresence>
              {cart.items.map(item => (
                <motion.div key={item.id} layout
                  initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20, height: 0 }} transition={{ duration: 0.3 }}
                  className="card p-4 flex gap-4">
                  <Link to={`/produto/${item.product.slug}`} className="flex-shrink-0">
                    <img src={imageUrl(item.product.image)} alt={item.product.name}
                      className="w-24 h-24 object-cover rounded-xl"
                      onError={e => { e.target.src = '/placeholder.svg' }} />
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link to={`/produto/${item.product.slug}`} style={{ textDecoration: 'none' }}>
                      <h3 className="font-display text-base mb-1 line-clamp-1 transition-opacity hover:opacity-70"
                        style={{ color: 'var(--heading)' }}>
                        {item.product.name}
                      </h3>
                    </Link>
                    <p className="text-xs mb-3" style={{ color: 'var(--text-light)' }}>{item.product.category_name}</p>
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center rounded-full overflow-hidden"
                        style={{ border: '1.5px solid var(--nat-light)' }}>
                        <button onClick={() => updateItem(item.id, item.quantity - 1)}
                          className="p-2 transition-colors" style={{ color: 'var(--text-mid)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <Minus size={13} />
                        </button>
                        <span className="w-10 text-center text-sm font-semibold" style={{ color: 'var(--text)' }}>
                          {item.quantity}
                        </span>
                        <button onClick={() => updateItem(item.id, item.quantity + 1)}
                          className="p-2 transition-colors" style={{ color: 'var(--text-mid)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <Plus size={13} />
                        </button>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="font-display text-lg font-bold" style={{ color: 'var(--heading)' }}>
                          R$ {parseFloat(item.subtotal).toFixed(2).replace('.', ',')}
                        </p>
                        <button onClick={() => removeItem(item.id)}
                          className="p-2 rounded-xl text-red-400 hover:text-red-600 transition-colors"
                          onMouseEnter={e => e.currentTarget.style.background = '#fff1f2'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Summary */}
          <div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sticky top-28">
              <h2 className="font-display text-xl mb-5" style={{ color: 'var(--heading)' }}>Resumo do Pedido</h2>

              <div className="pt-4 mb-6">
                <div className="flex justify-between items-baseline">
                  <span className="font-medium" style={{ color: 'var(--text)' }}>Total</span>
                  <span className="font-display text-2xl font-bold" style={{ color: 'var(--heading)' }}>
                    R$ {parseFloat(cart.total).toFixed(2).replace('.', ',')}
                  </span>
                </div>
                <p className="text-xs mt-1" style={{ color: 'var(--text-light)' }}>ou em até 12x no cartão</p>
              </div>

              {user
                ? <Link to="/checkout" className="btn-primary w-full justify-center text-base py-3.5">
                    Finalizar Compra <ArrowRight size={17} />
                  </Link>
                : <Link to="/login?next=/checkout" className="btn-primary w-full justify-center text-base py-3.5">
                    Entrar para Finalizar
                  </Link>
              }
              <Link to="/produtos" className="btn-ghost w-full justify-center mt-3 text-sm">
                <ArrowLeft size={15} /> Continuar Comprando
              </Link>

              <div className="mt-5 pt-5" style={{ borderTop: '1px solid var(--border)' }}>
                <p className="text-xs text-center mb-3" style={{ color: 'var(--text-light)' }}>Pagamentos aceitos</p>
                <div className="flex justify-center gap-2 flex-wrap">
                  {['PIX','Visa','Master','Boleto'].map(m => (
                    <span key={m} className="text-xs px-2.5 py-1 rounded-lg font-medium"
                      style={{ background: 'var(--nat-pale)', color: 'var(--nat-bright)' }}>
                      {m}
                    </span>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  )
}
