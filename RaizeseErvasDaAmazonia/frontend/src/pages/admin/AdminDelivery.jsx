import { useState } from 'react'
import { useQuery, useQueryClient } from 'react-query'
import { motion } from 'framer-motion'
import { Search, ChevronDown, Loader2, Truck, Edit2, Check } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

const DELIVERY_STATUS = [
  { value: '', label: 'Todos' },
  { value: 'preparing', label: 'Preparando' },
  { value: 'posted', label: 'Postado' },
  { value: 'in_transit', label: 'Em Trânsito' },
  { value: 'out_for_delivery', label: 'Saiu p/ Entrega' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'failed', label: 'Falhou' },
]

const STATUS_COLORS = {
  preparing: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
  posted: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  in_transit: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
  out_for_delivery: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400',
  delivered: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  failed: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
}

export default function AdminDelivery() {
  const [statusFilter, setStatusFilter] = useState('')
  const [editId, setEditId] = useState(null)
  const [editData, setEditData] = useState({})
  const qc = useQueryClient()

  const { data: deliveries, isLoading } = useQuery(
    ['admin-deliveries', statusFilter],
    () => adminAPI.deliveries({ status: statusFilter || undefined }).then(r => r.data),
    { keepPreviousData: true }
  )

  const startEdit = (delivery) => {
    setEditId(delivery.id)
    setEditData({ status: delivery.status, tracking_code: delivery.tracking_code || '', carrier: delivery.carrier || '', estimated_delivery: delivery.estimated_delivery || '' })
  }

  const saveEdit = async (id) => {
    try {
      await adminAPI.updateDelivery(id, editData)
      qc.invalidateQueries('admin-deliveries')
      toast.success('Entrega atualizada!')
      setEditId(null)
    } catch { toast.error('Erro ao atualizar') }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-1">Entregas</h1>
        <p className="text-gray-500 dark:text-slate-400 text-sm">Gerencie as entregas dos pedidos</p>
      </div>

      <div className="flex gap-3 mb-6">
        <div className="relative">
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input-field pr-10 appearance-none min-w-48">
            {DELIVERY_STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-48"><Loader2 className="w-6 h-6 animate-spin text-forest-600" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                  {['Entrega', 'Pedido', 'Cliente', 'Transportadora', 'Rastreamento', 'Previsão', 'Status', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {(deliveries?.results || deliveries || []).map(d => (
                  <motion.tr key={d.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="px-4 py-4 font-medium text-gray-600 dark:text-slate-400 text-sm">#{d.id}</td>
                    <td className="px-4 py-4 font-bold text-forest-700 dark:text-forest-400 text-sm">#{d.order}</td>
                    <td className="px-4 py-4 text-sm text-gray-600 dark:text-slate-400">
                      {d.order_user_email || d.order_user || '—'}
                    </td>
                    <td className="px-4 py-4">
                      {editId === d.id ? (
                        <input className="input-field text-xs py-1.5" value={editData.carrier} onChange={e => setEditData(p => ({...p, carrier: e.target.value}))} placeholder="Correios, etc" />
                      ) : (
                        <span className="text-sm text-gray-600 dark:text-slate-400">{d.carrier || '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {editId === d.id ? (
                        <input className="input-field text-xs py-1.5 w-36" value={editData.tracking_code} onChange={e => setEditData(p => ({...p, tracking_code: e.target.value}))} placeholder="AA123456789BR" />
                      ) : (
                        <span className="font-mono text-xs text-gray-700 dark:text-slate-300">{d.tracking_code || '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {editId === d.id ? (
                        <input type="date" className="input-field text-xs py-1.5" value={editData.estimated_delivery} onChange={e => setEditData(p => ({...p, estimated_delivery: e.target.value}))} />
                      ) : (
                        <span className="text-xs text-gray-500 dark:text-slate-400">{d.estimated_delivery ? format(new Date(d.estimated_delivery), 'dd/MM/yyyy') : '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {editId === d.id ? (
                        <select value={editData.status} onChange={e => setEditData(p => ({...p, status: e.target.value}))} className="input-field text-xs py-1.5">
                          {DELIVERY_STATUS.filter(s => s.value).map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      ) : (
                        <span className={`badge text-xs ${STATUS_COLORS[d.status] || 'bg-gray-100 text-gray-600'}`}>
                          {DELIVERY_STATUS.find(s => s.value === d.status)?.label || d.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {editId === d.id ? (
                        <div className="flex gap-1">
                          <button onClick={() => saveEdit(d.id)} className="p-2 rounded-xl text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 transition-colors"><Check size={15} /></button>
                          <button onClick={() => setEditId(null)} className="p-2 rounded-xl text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-xs">✕</button>
                        </div>
                      ) : (
                        <button onClick={() => startEdit(d)} className="p-2 rounded-xl text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors">
                          <Edit2 size={15} />
                        </button>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {(deliveries?.results || deliveries || []).length === 0 && !isLoading && (
              <div className="text-center py-12 text-gray-400 dark:text-slate-500">
                <Truck size={32} className="mx-auto mb-3 opacity-30" />
                Nenhuma entrega encontrada
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
