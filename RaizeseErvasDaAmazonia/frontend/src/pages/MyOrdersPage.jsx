import { useState } from 'react'
import { useQuery } from 'react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Package, ChevronDown, ChevronUp, Truck, Store, QrCode, CreditCard, FileText, ShoppingBag } from 'lucide-react'
import { ordersAPI } from '../services/api'
import { imageUrl } from '../utils/image'
import { Link } from 'react-router-dom'

const STATUS_CONFIG = {
  pending:   { label: 'Pendente',     color: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400' },
  confirmed: { label: 'Confirmado',   color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' },
  preparing: { label: 'Em preparo',   color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400' },
  shipped:   { label: 'Enviado',      color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400' },
  delivered: { label: 'Entregue',     color: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' },
  cancelled: { label: 'Cancelado',    color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' },
  refunded:  { label: 'Reembolsado',  color: 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400' },
}

const PAYMENT_LABELS = {
  pix: { label: 'PIX', icon: QrCode },
  credit_card: { label: 'Cartão de Crédito', icon: CreditCard },
  debit_card: { label: 'Cartão de Débito', icon: CreditCard },
  boleto: { label: 'Boleto', icon: FileText },
}

function OrderCard({ order }) {
  const [open, setOpen] = useState(false)
  const status = STATUS_CONFIG[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-600' }
  const PayIcon = PAYMENT_LABELS[order.payment?.method]?.icon || CreditCard
  const date = new Date(order.created_at).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: 'var(--surface-card)', border: '1px solid var(--border)' }}
    >
      {/* Header */}
      <button onClick={() => setOpen(v => !v)} className="w-full text-left p-5 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: 'var(--nat-pale)' }}>
          <Package size={18} style={{ color: 'var(--nat-bright)' }} />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm" style={{ color: 'var(--heading)' }}>Pedido #{order.id}</span>
            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${status.color}`}>{status.label}</span>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
              order.delivery_type === 'pickup'
                ? 'bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400'
                : 'bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400'
            }`}>
              {order.delivery_type === 'pickup' ? 'Retirada' : 'Delivery'}
            </span>
          </div>
          <p className="text-xs mt-0.5" style={{ color: 'var(--text-light)' }}>{date}</p>
        </div>

        <div className="text-right flex-shrink-0">
          <p className="font-bold font-display text-base" style={{ color: 'var(--heading)' }}>
            R$ {parseFloat(order.total).toFixed(2).replace('.', ',')}
          </p>
          <p className="text-xs" style={{ color: 'var(--text-light)' }}>
            {order.items?.length} {order.items?.length === 1 ? 'item' : 'itens'}
          </p>
        </div>

        <div style={{ color: 'var(--text-light)' }}>
          {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </div>
      </button>

      {/* Expandable detail */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 space-y-4" style={{ borderTop: '1px solid var(--border)' }}>

              {/* Items */}
              <div className="pt-4 space-y-3">
                {(order.items || []).map(item => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0"
                      style={{ background: 'var(--nat-pale)' }}>
                      {item.product ? (
                        <img src={imageUrl(item.product.image)} alt={item.product_name}
                          className="w-full h-full object-cover"
                          onError={e => { e.target.style.display = 'none' }} />
                      ) : null}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium line-clamp-1" style={{ color: 'var(--text)' }}>{item.product_name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-light)' }}>x{item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold flex-shrink-0" style={{ color: 'var(--heading)' }}>
                      R$ {(parseFloat(item.price) * item.quantity).toFixed(2).replace('.', ',')}
                    </p>
                  </div>
                ))}
              </div>

              {/* Info row */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                {/* Pagamento */}
                <div className="rounded-xl p-3" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <p className="text-[10px] uppercase font-semibold tracking-wider mb-1" style={{ color: 'var(--text-light)' }}>Pagamento</p>
                  <div className="flex items-center gap-1.5">
                    <PayIcon size={13} style={{ color: 'var(--nat-bright)' }} />
                    <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>
                      {PAYMENT_LABELS[order.payment?.method]?.label || '—'}
                    </span>
                  </div>
                </div>

                {/* Entrega */}
                <div className="rounded-xl p-3" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
                  <p className="text-[10px] uppercase font-semibold tracking-wider mb-1" style={{ color: 'var(--text-light)' }}>Entrega</p>
                  <div className="flex items-center gap-1.5">
                    {order.delivery_type === 'pickup'
                      ? <Store size={13} style={{ color: 'var(--nat-bright)' }} />
                      : <Truck size={13} style={{ color: 'var(--nat-bright)' }} />}
                    <span className="text-xs font-medium" style={{ color: 'var(--text)' }}>
                      {order.delivery_type === 'pickup' ? 'Retirar na loja' : 'Delivery'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Endereço se delivery */}
              {order.address_detail && (
                <div className="rounded-xl p-3 text-xs" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text-light)' }}>
                  <p className="font-semibold mb-0.5" style={{ color: 'var(--text)' }}>Endereço de entrega</p>
                  <p>{order.address_detail.street}, {order.address_detail.number} — {order.address_detail.neighborhood}</p>
                  <p>{order.address_detail.city}/{order.address_detail.state} · CEP {order.address_detail.cep}</p>
                </div>
              )}

              {/* Observações */}
              {order.notes && (
                <p className="text-xs italic px-1" style={{ color: 'var(--text-light)' }}>"{order.notes}"</p>
              )}

              {/* Total */}
              <div className="flex justify-between items-center pt-2" style={{ borderTop: '1px solid var(--border)' }}>
                <span className="text-sm font-medium" style={{ color: 'var(--text-light)' }}>Total</span>
                <span className="font-display text-lg font-bold" style={{ color: 'var(--nat-forest)' }}>
                  R$ {parseFloat(order.total).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function MyOrdersPage() {
  const { data: orders = [], isLoading } = useQuery(
    'my-orders',
    () => ordersAPI.list().then(r => r.data.results || r.data)
  )

  return (
    <div className="min-h-screen pt-24" style={{ background: 'var(--surface)' }}>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-2xl flex items-center justify-center"
            style={{ background: 'var(--nat-pale)' }}>
            <ShoppingBag size={20} style={{ color: 'var(--nat-bright)' }} />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold" style={{ color: 'var(--heading)' }}>Meus Pedidos</h1>
            <p className="text-sm" style={{ color: 'var(--text-light)' }}>
              {orders.length} {orders.length === 1 ? 'pedido realizado' : 'pedidos realizados'}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 rounded-full animate-spin" style={{ borderColor: 'var(--nat-bright)', borderTopColor: 'transparent' }} />
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-20">
            <Package size={48} className="mx-auto mb-4 opacity-20" style={{ color: 'var(--text-light)' }} />
            <p className="font-medium mb-1" style={{ color: 'var(--text)' }}>Nenhum pedido ainda</p>
            <p className="text-sm mb-6" style={{ color: 'var(--text-light)' }}>Seus pedidos aparecerão aqui.</p>
            <Link to="/produtos" className="btn-primary inline-flex">Ver produtos</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map(order => <OrderCard key={order.id} order={order} />)}
          </div>
        )}
      </div>
    </div>
  )
}
