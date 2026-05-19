import { useState } from 'react'
import { useQuery, useQueryClient } from 'react-query'
import { motion } from 'framer-motion'
import { Search, ToggleLeft, ToggleRight, Loader2, Phone } from 'lucide-react'
import { adminAPI } from '../../services/api'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

export default function AdminCustomers() {
  const [search, setSearch] = useState('')
  const qc = useQueryClient()

  const { data: customers, isLoading } = useQuery(
    ['admin-customers', search],
    () => adminAPI.customers({ search }).then(r => r.data),
    { keepPreviousData: true }
  )

  const toggleActive = async (customer) => {
    try {
      await adminAPI.toggleCustomer(customer.id)
      qc.invalidateQueries('admin-customers')
      toast.success(`Cliente ${customer.is_active ? 'desativado' : 'ativado'}`)
    } catch { toast.error('Erro ao alterar status') }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-1">Clientes</h1>
        <p className="text-gray-500 dark:text-slate-400 text-sm">{customers?.count || 0} clientes cadastrados</p>
      </div>

      <div className="relative mb-6">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" placeholder="Buscar por nome ou email..." value={search} onChange={e => setSearch(e.target.value)} className="input-field pl-12" />
      </div>

      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-48"><Loader2 className="w-6 h-6 animate-spin text-forest-600" /></div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/40">
                  {['Cliente', 'Email', 'Pedidos', 'Total Gasto', 'Cadastro', 'Status', ''].map(h => (
                    <th key={h} className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-slate-800">
                {(customers?.results || customers || []).map(customer => (
                  <motion.tr key={customer.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="hover:bg-gray-50 dark:hover:bg-slate-800/20 transition-colors">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-forest-600 text-white text-xs flex items-center justify-center font-bold flex-shrink-0">
                          {(customer.first_name?.[0] || customer.email?.[0] || '?').toUpperCase()}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-800 dark:text-slate-200">
                            {[customer.first_name, customer.last_name].filter(Boolean).join(' ') || 'Sem nome'}
                          </p>
                          {customer.phone ? (
                            <span className="hidden sm:inline-flex items-center gap-1 mt-0.5 text-xs font-medium text-forest-700 dark:text-forest-400 bg-forest-50 dark:bg-forest-900/30 px-2 py-0.5 rounded-full">
                              <Phone size={10} />
                              {customer.phone}
                            </span>
                          ) : (
                            <span className="hidden sm:block text-xs text-gray-300 dark:text-slate-600 mt-0.5">Sem telefone</span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-600 dark:text-slate-400">{customer.email}</td>
                    <td className="px-5 py-4 text-center">
                      <span className="text-sm font-bold text-gray-800 dark:text-slate-200">{customer.order_count}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm font-semibold text-forest-700 dark:text-forest-300">
                        R$ {parseFloat(customer.total_spent || 0).toFixed(2).replace('.', ',')}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400 whitespace-nowrap">
                      {customer.created_at ? format(new Date(customer.created_at), 'dd/MM/yyyy') : '—'}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`badge text-xs ${customer.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400' : 'bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400'}`}>
                        {customer.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <button onClick={() => toggleActive(customer)}
                        className={`p-2 rounded-xl transition-colors ${customer.is_active ? 'text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20' : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                        title={customer.is_active ? 'Desativar cliente' : 'Ativar cliente'}>
                        {customer.is_active ? <ToggleRight size={20} /> : <ToggleLeft size={20} />}
                      </button>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {(customers?.results || customers || []).length === 0 && !isLoading && (
              <div className="text-center py-12 text-gray-400 dark:text-slate-500">Nenhum cliente encontrado</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
