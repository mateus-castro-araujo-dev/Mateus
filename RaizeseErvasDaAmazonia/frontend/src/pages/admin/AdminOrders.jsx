import { useState, useCallback } from 'react'
import { useQuery, useQueryClient } from 'react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Search, Eye, Package, X, ChevronDown, Loader2, Bell } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'
import { useNewOrders } from '../../context/NewOrdersContext'

const PAYMENT_LABELS = {
  pix: 'PIX',
  credit_card: 'Cartão de Crédito',
  debit_card: 'Cartão de Débito',
  boleto: 'Boleto',
}

const STATUS_OPTIONS = [
  { value: '', label: 'Todos' },
  { value: 'pending', label: 'Pendente' },
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'preparing', label: 'Em preparo' },
  { value: 'shipped', label: 'Enviado' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'cancelled', label: 'Cancelado' },
]

const STATUS_COLORS = {
  pending: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
  confirmed: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  preparing: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
  shipped: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400',
  delivered: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
  refunded: 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400',
}

// ─── New-order notification banner ─────────────────────────────────────────
function NewOrdersBanner({ count, customers, onView, onDismiss }) {
  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          key="new-orders-banner"
          initial={{ opacity: 0, y: -24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -24, scale: 0.96 }}
          transition={{ type: 'spring', damping: 22, stiffness: 320 }}
          className="fixed top-6 left-1/2 -translate-x-1/2 z-[9999] w-full max-w-md px-4"
        >
          <div className="relative flex items-center gap-4 bg-white dark:bg-[#0d1612] border border-forest-200 dark:border-forest-800/60 rounded-2xl shadow-2xl px-5 py-4 overflow-hidden">
            {/* Green accent strip */}
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-forest-400 to-forest-600 rounded-l-2xl" />

            {/* Pulsing icon */}
            <div className="relative flex-shrink-0">
              <div className="w-11 h-11 rounded-xl bg-forest-50 dark:bg-forest-900/40 flex items-center justify-center">
                <Bell size={20} className="text-forest-600 dark:text-forest-400" />
              </div>
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow">
                {count > 99 ? '99+' : count}
              </span>
              {/* Ripple */}
              <motion.span
                className="absolute inset-0 rounded-xl bg-forest-500/20"
                animate={{ scale: [1, 1.6], opacity: [0.6, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeOut' }}
              />
            </div>

            {/* Text */}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-gray-900 dark:text-slate-100 text-sm">
                {count === 1 ? 'Novo pedido recebido!' : `${count} novos pedidos recebidos!`}
              </p>
              {customers.length > 0 && (
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5 truncate">
                  {customers.length === 1
                    ? `De: ${customers[0]}`
                    : `De: ${customers.slice(0, 2).join(', ')}${customers.length > 2 ? ` +${customers.length - 2}` : ''}`}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                onClick={onView}
                className="px-3 py-1.5 rounded-xl bg-forest-600 hover:bg-forest-700 text-white text-xs font-semibold transition-colors"
              >
                Ver
              </button>
              <button
                onClick={onDismiss}
                className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={15} />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ─── Main component ─────────────────────────────────────────────────────────
export default function AdminOrders() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [trackingCode, setTrackingCode] = useState('')
  const qc = useQueryClient()

  // Consume shared new-orders context (polling lives in AdminLayout)
  const { orders: newOrders, clear: clearNewOrders } = useNewOrders()

  // ── Main orders query (respects filters) ──────────────────────────────────
  const { data: orders, isLoading } = useQuery(
    ['admin-orders', search, statusFilter],
    () => adminAPI.orders({ search, status: statusFilter || undefined }).then(r => r.data),
    { keepPreviousData: true }
  )

  const dismissBanner = useCallback(() => clearNewOrders(), [clearNewOrders])

  const viewNewOrders = useCallback(() => {
    setSearch('')
    setStatusFilter('pending')
    qc.invalidateQueries('admin-orders')
    clearNewOrders()
  }, [qc, clearNewOrders])

  // Extract unique customer names from new orders
  const newCustomers = [...new Set(newOrders.map(o => o.user_name || o.user_email || 'Cliente').filter(Boolean))]

  // ── Status update ─────────────────────────────────────────────────────────
  const handleUpdateStatus = async (orderId, newStatus) => {
    setUpdatingStatus(true)
    try {
      await adminAPI.updateOrderStatus(orderId, newStatus, trackingCode)
      qc.invalidateQueries('admin-orders')
      qc.invalidateQueries('admin-dashboard')
      if (selectedOrder?.id === orderId) {
        const { data } = await adminAPI.orders({}).then(r => r)
        const updated = (data?.results || data || []).find(o => o.id === orderId)
        if (updated) setSelectedOrder(updated)
      }
      toast.success('Status atualizado!')
    } catch { toast.error('Erro ao atualizar status') }
    finally { setUpdatingStatus(false) }
  }

  return (
    <div>
      {/* ── New-orders popup ───────────────────────────────────────────────── */}
      <NewOrdersBanner
        count={newOrders.length}
        customers={newCustomers}
        onView={viewNewOrders}
        onDismiss={dismissBanner}
      />

      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-1">Pedidos</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm">{orders?.count || 0} pedidos encontrados</p>
        </div>
        {/* Live indicator */}
        <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-slate-500">
          <motion.span
            className="w-2 h-2 rounded-full bg-forest-500"
            animate={{ opacity: [1, 0.3, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          Atualização automática
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" placeholder="Buscar por cliente..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-12" />
        </div>
        <div className="relative">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input-field pr-10 appearance-none min-w-40">
            {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-48"><Loader2 className="w-6 h-6 animate-spin text-forest-600" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                  {['Pedido', 'Cliente', 'Status', 'Pagamento', 'Total', 'Data', ''].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {(orders?.results || orders || []).map(order => {
                  const isNew = newOrders.some(n => n.id === order.id)
                  return (
                    <motion.tr
                      key={order.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`hover:bg-gray-50 dark:hover:bg-slate-800/20 transition-colors cursor-pointer ${
                        isNew ? 'bg-forest-50/60 dark:bg-forest-900/10' : ''
                      }`}
                      onClick={() => setSelectedOrder(order)}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-forest-700 dark:text-forest-400 text-sm">#{order.id}</span>
                          {isNew && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 bg-forest-100 dark:bg-forest-900/40 text-forest-700 dark:text-forest-400 rounded-full uppercase tracking-wide">
                              Novo
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-gray-800 dark:text-slate-200">{order.user_name || 'N/A'}</p>
                        <p className="text-xs text-gray-400">{order.user_email}</p>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`badge text-xs ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}>
                          {STATUS_OPTIONS.find(s => s.value === order.status)?.label || order.status}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-xs text-gray-500 dark:text-slate-400 uppercase">
                          {PAYMENT_LABELS[order.payment?.method] || '—'}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <p className="text-sm font-bold text-gray-800 dark:text-slate-200">R$ {parseFloat(order.total).toFixed(2).replace('.', ',')}</p>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-400 dark:text-slate-500 whitespace-nowrap">
                        {order.created_at ? format(new Date(order.created_at), 'dd/MM/yy HH:mm') : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <button className="p-2 rounded-xl text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors" onClick={e => { e.stopPropagation(); setSelectedOrder(order) }}>
                          <Eye size={15} />
                        </button>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
            {(orders?.results || orders || []).length === 0 && !isLoading && (
              <div className="text-center py-12 text-gray-400 dark:text-slate-500">Nenhum pedido encontrado</div>
            )}
          </div>
        )}
      </div>

      {/* Order detail modal */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-end bg-black/60 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setSelectedOrder(null) }}>
            <motion.div
              initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="bg-white dark:bg-[#0d1612] w-full max-w-lg h-full overflow-y-auto shadow-2xl"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100 dark:border-slate-800 sticky top-0 bg-white dark:bg-[#0d1612] z-10">
                <div>
                  <h2 className="font-display text-xl font-bold text-gray-900 dark:text-slate-100">Pedido #{selectedOrder.id}</h2>
                  <p className="text-xs text-gray-400">{selectedOrder.created_at ? format(new Date(selectedOrder.created_at), "dd/MM/yyyy 'às' HH:mm") : ''}</p>
                </div>
                <button onClick={() => setSelectedOrder(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Status update */}
                <div className="card p-4">
                  <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-3">Atualizar Status</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {STATUS_OPTIONS.filter(s => s.value).map(s => (
                      <button key={s.value}
                        onClick={() => handleUpdateStatus(selectedOrder.id, s.value)}
                        disabled={updatingStatus || selectedOrder.status === s.value}
                        className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all ${
                          selectedOrder.status === s.value
                            ? `${STATUS_COLORS[s.value]} opacity-100`
                            : 'bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-gray-700'
                        }`}>
                        {updatingStatus && selectedOrder.status !== s.value ? <Loader2 size={10} className="animate-spin inline mr-1" /> : null}
                        {s.label}
                      </button>
                    ))}
                  </div>
                  {selectedOrder.status === 'preparing' && (
                    <div className="flex gap-2 mt-2">
                      <input className="input-field text-sm py-2" placeholder="Código de rastreamento" value={trackingCode} onChange={e => setTrackingCode(e.target.value)} />
                    </div>
                  )}
                </div>

                {/* Customer */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-3">Cliente</p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-forest-600 text-white flex items-center justify-center font-bold">
                      {(selectedOrder.user_name?.[0] || '?').toUpperCase()}
                    </div>
                    <div>
                      <p className="font-medium text-gray-800 dark:text-slate-200">{selectedOrder.user_name}</p>
                      <p className="text-sm text-gray-500 dark:text-slate-400">{selectedOrder.user_email}</p>
                    </div>
                  </div>
                </div>

                {/* Store + Delivery type */}
                <div className="flex gap-3 flex-wrap">
                  {selectedOrder.store && (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Loja</p>
                      <span className="inline-block text-xs font-semibold px-3 py-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                        {selectedOrder.store === 'parnaiba' ? 'Parnaíba - PI' : 'Fortaleza - CE'}
                      </span>
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Recebimento</p>
                    <span className={`inline-block text-xs font-semibold px-3 py-1 rounded-full ${
                      selectedOrder.delivery_type === 'pickup'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    }`}>
                      {selectedOrder.delivery_type === 'pickup' ? 'Retirar na loja' : 'Delivery'}
                    </span>
                  </div>
                </div>

                {/* Delivery address */}
                {selectedOrder.address_detail && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Endereço de Entrega</p>
                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl text-sm text-gray-600 dark:text-slate-400">
                      <p>{selectedOrder.address_detail.street}, {selectedOrder.address_detail.number}</p>
                      <p>{selectedOrder.address_detail.neighborhood} — {selectedOrder.address_detail.city}/{selectedOrder.address_detail.state}</p>
                      <p>CEP: {selectedOrder.address_detail.cep}</p>
                    </div>
                  </div>
                )}

                {/* Items */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-3">Itens do Pedido</p>
                  <div className="space-y-2">
                    {(selectedOrder.items || []).map(item => (
                      <div key={item.id} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-slate-800 last:border-0">
                        <div className="flex items-center gap-2">
                          <Package size={14} className="text-forest-500" />
                          <span className="text-sm text-gray-700 dark:text-slate-300">{item.product_name}</span>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium text-gray-800 dark:text-slate-200">x{item.quantity}</p>
                          <p className="text-xs text-gray-400">R$ {parseFloat(item.price).toFixed(2).replace('.', ',')}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Totals */}
                <div className="card p-4 space-y-2">
                  <div className="flex justify-between text-sm text-gray-500 dark:text-slate-400">
                    <span>Subtotal</span>
                    <span>R$ {parseFloat(selectedOrder.subtotal).toFixed(2).replace('.', ',')}</span>
                  </div>
                  <div className="flex justify-between text-sm text-gray-500 dark:text-slate-400">
                    <span>Frete</span>
                    <span>{parseFloat(selectedOrder.shipping_cost) === 0 ? 'Grátis' : `R$ ${parseFloat(selectedOrder.shipping_cost).toFixed(2).replace('.', ',')}`}</span>
                  </div>
                  <div className="flex justify-between font-bold text-gray-900 dark:text-slate-100 pt-2 border-t border-gray-100 dark:border-slate-800">
                    <span>Total</span>
                    <span>R$ {parseFloat(selectedOrder.total).toFixed(2).replace('.', ',')}</span>
                  </div>
                </div>

                {/* Payment */}
                {selectedOrder.payment && (
                  <div>
                    <p className="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Pagamento</p>
                    <div className="p-3 bg-gray-50 dark:bg-slate-800/40 rounded-xl">
                      <p className="text-sm text-gray-700 dark:text-slate-300">
                        <span className="font-medium">{PAYMENT_LABELS[selectedOrder.payment.method] || selectedOrder.payment.method}</span>
                        {' — '}
                        <span className={selectedOrder.payment.status === 'approved' ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}>
                          {selectedOrder.payment.status === 'approved' ? 'Aprovado' : 'Pendente'}
                        </span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
