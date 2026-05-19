import { useQuery } from 'react-query'
import { motion } from 'framer-motion'
import { adminAPI } from '../../services/api'
import { TrendingUp, ShoppingBag, Users, Package, AlertTriangle, Clock, Loader2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const StatCard = ({ label, value, sub, icon: Icon, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay }}
    className="card p-5"
  >
    <div className="flex items-start justify-between mb-4">
      <div className={`p-3 rounded-2xl ${color}`}>
        <Icon size={22} className="text-white" />
      </div>
    </div>
    <p className="font-display text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">{value}</p>
    <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</p>
    {sub && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{sub}</p>}
  </motion.div>
)

const STATUS_COLORS = {
  pending: 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400',
  confirmed: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400',
  preparing: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400',
  shipped: 'bg-cyan-100 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-400',
  delivered: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400',
  cancelled: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400',
}

const STATUS_LABELS = {
  pending: 'Pendente', confirmed: 'Confirmado', preparing: 'Em preparo',
  shipped: 'Enviado', delivered: 'Entregue', cancelled: 'Cancelado',
}

export default function AdminDashboard() {
  const { data, isLoading } = useQuery('admin-dashboard', () =>
    adminAPI.dashboard().then(r => r.data), { refetchInterval: 30000 }
  )

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-forest-600" />
      </div>
    )
  }

  const { stats, recent_orders, top_products } = data || { stats: {}, recent_orders: [], top_products: [] }

  const statCards = [
    { label: 'Pedidos Hoje', value: stats.orders_today || 0, sub: `${stats.orders_week || 0} nesta semana`, icon: ShoppingBag, color: 'bg-blue-500', delay: 0 },
    { label: 'Receita do Mês', value: `R$ ${(stats.revenue_month || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, sub: 'Apenas pedidos entregues', icon: TrendingUp, color: 'bg-amazon-500', delay: 0.05 },
    { label: 'Total de Clientes', value: stats.total_customers || 0, icon: Users, color: 'bg-purple-500', delay: 0.1 },
    { label: 'Pendentes', value: stats.pending_orders || 0, sub: 'Aguardando confirmação', icon: Clock, color: 'bg-amber-500', delay: 0.15 },
    { label: 'Produtos Ativos', value: stats.total_products || 0, icon: Package, color: 'bg-forest-600', delay: 0.2 },
    { label: 'Estoque Baixo', value: stats.low_stock || 0, sub: '5 unidades ou menos', icon: AlertTriangle, color: 'bg-red-500', delay: 0.25 },
  ]

  return (
    <div>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-8">
        <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-gray-100 mb-1">Dashboard</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm">Visão geral do negócio em tempo real</p>
      </motion.div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {statCards.map(s => <StatCard key={s.label} {...s} />)}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Recent orders */}
        <div className="lg:col-span-2 card overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-gray-900 dark:text-gray-100">Pedidos Recentes</h2>
            <a href="/admin/pedidos" className="text-sm text-forest-600 dark:text-forest-400 hover:underline">Ver todos</a>
          </div>
          <div className="divide-y divide-gray-50 dark:divide-slate-800">
            {recent_orders.length === 0 ? (
              <p className="p-6 text-sm text-gray-400 dark:text-gray-500 text-center">Nenhum pedido ainda</p>
            ) : (
              recent_orders.map(order => (
                <div key={order.id} className="px-5 py-4 flex items-center gap-4 hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-forest-100 dark:bg-slate-800 flex items-center justify-center text-forest-600 dark:text-forest-400 font-bold text-xs flex-shrink-0">
                    #{order.id}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                      {order.user_name || order.user_email}
                    </p>
                    <p className="text-xs text-gray-400 dark:text-gray-500">
                      {order.created_at ? formatDistanceToNow(new Date(order.created_at), { addSuffix: true, locale: ptBR }) : ''}
                    </p>
                  </div>
                  <span className={`badge text-xs ${STATUS_COLORS[order.status] || 'bg-gray-100 text-gray-600'}`}>
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                  <p className="text-sm font-bold text-forest-800 dark:text-forest-200 flex-shrink-0">
                    R$ {parseFloat(order.total).toFixed(2).replace('.', ',')}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Top products */}
        <div className="card overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-gray-900 dark:text-gray-100">Mais Vendidos</h2>
          </div>
          <div className="p-5 space-y-4">
            {top_products.length === 0 ? (
              <p className="text-sm text-gray-400 dark:text-gray-500 text-center py-4">Nenhum dado ainda</p>
            ) : (
              top_products.map((p, i) => (
                <div key={p.product_name} className="flex items-center gap-3">
                  <span className="w-6 h-6 flex-shrink-0 rounded-full bg-forest-100 dark:bg-slate-800 text-forest-700 dark:text-forest-300 text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{p.product_name}</p>
                    <div className="mt-1 h-1.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-forest-600 rounded-full transition-all"
                        style={{ width: `${Math.min(100, (p.total_sold / (top_products[0]?.total_sold || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-gray-600 dark:text-gray-400 flex-shrink-0">
                    {p.total_sold}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
