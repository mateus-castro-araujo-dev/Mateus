import { useState } from 'react'
import { useQuery } from 'react-query'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { adminAPI } from '../../services/api'
import { TrendingUp, DollarSign, ShoppingBag, Loader2, MapPin } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const PAYMENT_COLORS = { pix: '#14b57a', credit_card: '#3b82f6', debit_card: '#8b5cf6', boleto: '#f59e0b' }
const PAYMENT_LABELS = { pix: 'PIX', credit_card: 'Crédito', debit_card: 'Débito', boleto: 'Boleto' }
const STATUS_LABELS = { pending: 'Pendente', confirmed: 'Confirmado', preparing: 'Em preparo', shipped: 'Enviado', delivered: 'Entregue' }
const STATUS_COLORS = { pending: '#f59e0b', confirmed: '#3b82f6', preparing: '#8b5cf6', shipped: '#06b6d4', delivered: '#14b57a' }
const PERIODS = [{ value: '7', label: '7 dias' }, { value: '30', label: '30 dias' }, { value: '90', label: '90 dias' }]
const STORES = [{ value: '', label: 'Todas' }, { value: 'parnaiba', label: 'Parnaíba' }, { value: 'fortaleza', label: 'Fortaleza' }]

const fmt = (v) => `R$ ${parseFloat(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-white dark:bg-[#0d1612] border border-gray-200 dark:border-slate-700 rounded-xl p-3 shadow-lg text-xs">
      <p className="text-gray-500 mb-1">{label}</p>
      <p className="font-bold text-forest-700 dark:text-forest-300">{fmt(payload[0].value)}</p>
      {payload[1] && <p className="text-gray-500">{payload[1].value} pedidos</p>}
    </div>
  )
}

export default function AdminFinances() {
  const [period, setPeriod] = useState('30')
  const [store, setStore] = useState('')

  const { data, isLoading } = useQuery(
    ['admin-finances', period, store],
    () => adminAPI.finances(period, store).then(r => r.data),
    { refetchInterval: 60000 }
  )

  const chartData = (data?.daily || []).map(d => ({
    day: d.day ? format(parseISO(d.day), 'dd/MM', { locale: ptBR }) : '',
    receita: parseFloat(d.revenue || 0),
    pedidos: d.count || 0,
  }))

  const pieData = (data?.by_payment || []).map(p => ({
    name: PAYMENT_LABELS[p.method] || p.method,
    value: parseFloat(p.total || 0),
    color: PAYMENT_COLORS[p.method] || '#6b7280',
  }))

  const statusData = (data?.by_status || []).map(s => ({
    name: STATUS_LABELS[s.status] || s.status,
    count: s.count,
    total: parseFloat(s.total || 0),
    color: STATUS_COLORS[s.status] || '#6b7280',
  }))

  const storeData = (data?.by_store || []).map(s => ({
    name: s.store === 'parnaiba' ? 'Parnaíba - PI' : 'Fortaleza - CE',
    count: s.count,
    total: parseFloat(s.total || 0),
  }))

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <Loader2 className="w-8 h-8 animate-spin text-forest-600" />
    </div>
  )

  return (
    <div>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-1">Financeiro</h1>
          <p className="text-gray-500 dark:text-slate-400 text-sm">Análise de receitas e pedidos</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="flex gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800/50">
            {STORES.map(s => (
              <button key={s.value} onClick={() => setStore(s.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  store === s.value ? 'bg-white dark:bg-slate-700 shadow text-gray-900 dark:text-slate-100' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700'
                }`}>
                {s.label}
              </button>
            ))}
          </div>
          <div className="flex gap-1 p-1 rounded-xl bg-gray-100 dark:bg-slate-800/50">
            {PERIODS.map(p => (
              <button key={p.value} onClick={() => setPeriod(p.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  period === p.value ? 'bg-forest-700 text-white shadow' : 'text-gray-500 dark:text-slate-400 hover:text-gray-700'
                }`}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Receita Total', value: fmt(data?.total_revenue), sub: 'Todos os pedidos ativos', icon: DollarSign, color: 'bg-amazon-500' },
          { label: `Receita (${period}d)`, value: fmt(data?.period_revenue), sub: `Últimos ${period} dias`, icon: TrendingUp, color: 'bg-forest-600' },
          { label: 'Total de Pedidos', value: data?.total_orders ?? 0, sub: 'Exceto cancelados', icon: ShoppingBag, color: 'bg-blue-500' },
          { label: `Pedidos (${period}d)`, value: data?.period_orders ?? 0, sub: `Últimos ${period} dias`, icon: ShoppingBag, color: 'bg-purple-500' },
        ].map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="card p-4">
            <div className={`w-9 h-9 rounded-xl ${s.color} flex items-center justify-center mb-3`}>
              <s.icon size={17} className="text-white" />
            </div>
            <p className="font-display text-2xl font-bold text-gray-900 dark:text-slate-100 mb-0.5">{s.value}</p>
            <p className="text-xs text-gray-600 dark:text-slate-400">{s.label}</p>
            <p className="text-[10px] text-gray-400 dark:text-slate-500 mt-0.5">{s.sub}</p>
          </motion.div>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid lg:grid-cols-3 gap-6 mb-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="card p-6 lg:col-span-2">
          <h2 className="font-display text-base font-bold text-gray-900 dark:text-slate-100 mb-5">Receita por Dia</h2>
          {chartData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm">Nenhum dado para o período</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} barSize={14}>
                <XAxis dataKey="day" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false}
                  tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="receita" fill="#1a6b1c" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="card p-6">
          <h2 className="font-display text-base font-bold text-gray-900 dark:text-slate-100 mb-5">Formas de Pagamento</h2>
          {pieData.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-gray-400 text-sm text-center">Nenhum pagamento ainda</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={68} dataKey="value" paddingAngle={3}>
                    {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip formatter={(v) => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-3">
                {pieData.map(p => (
                  <div key={p.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: p.color }} />
                      <span className="text-gray-600 dark:text-slate-400">{p.name}</span>
                    </div>
                    <span className="font-medium text-gray-800 dark:text-slate-200">{fmt(p.value)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.div>
      </div>

      {/* Charts row 2 */}
      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="card p-6">
          <h2 className="font-display text-base font-bold text-gray-900 dark:text-slate-100 mb-5">Pedidos por Status</h2>
          {statusData.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400 text-sm">Nenhum pedido</div>
          ) : (
            <div className="space-y-3">
              {statusData.map(s => (
                <div key={s.name} className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                  <span className="text-sm text-gray-600 dark:text-slate-400 w-28 flex-shrink-0">{s.name}</span>
                  <div className="flex-1 h-1.5 rounded-full bg-gray-100 dark:bg-slate-800">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{ background: s.color, width: `${Math.min(100, (s.count / (data?.total_orders || 1)) * 100)}%` }} />
                  </div>
                  <span className="text-sm font-semibold text-gray-800 dark:text-slate-200 flex-shrink-0 w-8 text-right">{s.count}</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="card p-6">
          <h2 className="font-display text-base font-bold text-gray-900 dark:text-slate-100 mb-5 flex items-center gap-2">
            <MapPin size={16} className="text-forest-600" /> Receita por Loja
          </h2>
          {storeData.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-gray-400 text-sm">Nenhum pedido</div>
          ) : (
            <div className="space-y-5">
              {storeData.map((s, i) => (
                <div key={s.name}>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-gray-700 dark:text-slate-300">{s.name}</span>
                    <div className="text-right">
                      <span className="font-bold text-gray-900 dark:text-slate-100">{fmt(s.total)}</span>
                      <span className="text-xs text-gray-400 ml-1">· {s.count} ped.</span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-gray-100 dark:bg-slate-800">
                    <div className="h-full rounded-full transition-all duration-700"
                      style={{
                        background: i === 0 ? '#1a6b1c' : '#3b82f6',
                        width: `${Math.min(100, storeData.length > 1
                          ? (s.total / Math.max(...storeData.map(x => x.total || 0.01))) * 100
                          : 100)}%`
                      }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
