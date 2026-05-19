import { useParams } from 'react-router-dom'
import { useQuery } from 'react-query'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { CheckCircle, Package, ArrowRight, QrCode, Copy } from 'lucide-react'
import { ordersAPI } from '../services/api'
import toast from 'react-hot-toast'

const STATUS_LABELS = {
  pending: 'Pendente', confirmed: 'Confirmado', preparing: 'Em preparo',
  shipped: 'Enviado', delivered: 'Entregue', cancelled: 'Cancelado',
}

export default function OrderSuccessPage() {
  const { id } = useParams()
  const { data: order } = useQuery(['order', id], () => ordersAPI.detail(id).then(r => r.data))

  const copyPix = () => {
    if (order?.payment?.pix_key) {
      navigator.clipboard.writeText(order.payment.pix_key)
      toast.success('Chave PIX copiada!')
    }
  }

  return (
    <div className="min-h-screen pt-24 bg-white dark:bg-[#0a0f0d] flex items-center justify-center px-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-lg w-full text-center"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className="inline-flex items-center justify-center w-24 h-24 bg-amazon-100 dark:bg-amazon-900/30 text-amazon-600 dark:text-amazon-400 rounded-full mb-6"
        >
          <CheckCircle size={48} />
        </motion.div>

        <h1 className="font-display text-4xl font-bold text-gray-900 dark:text-slate-100 mb-3">
          Pedido Confirmado!
        </h1>
        <p className="text-gray-500 dark:text-slate-400 mb-2">
          Seu pedido #{id} foi recebido com sucesso.
        </p>
        <p className="text-sm text-gray-400 dark:text-slate-500 mb-8">
          Você receberá atualizações por email.
        </p>

        {/* PIX payment */}
        {order?.payment?.method === 'pix' && order?.payment?.pix_key && (
          <div className="card p-5 mb-6 text-left">
            <div className="flex items-center gap-2 mb-3">
              <QrCode size={20} className="text-amazon-500" />
              <h3 className="font-semibold text-gray-800 dark:text-slate-200">Pague com PIX</h3>
            </div>
            <p className="text-sm text-gray-500 dark:text-slate-400 mb-4">
              Valor: <strong className="text-forest-700 dark:text-forest-400">R$ {parseFloat(order.total).toFixed(2).replace('.', ',')}</strong>
            </p>
            <div className="bg-gray-50 dark:bg-slate-800/40 rounded-xl p-3 font-mono text-xs text-gray-600 dark:text-slate-400 break-all mb-3">
              {order.payment.pix_key}
            </div>
            <button onClick={copyPix} className="btn-primary w-full justify-center text-sm py-2.5">
              <Copy size={15} /> Copiar Chave PIX
            </button>
          </div>
        )}

        {/* Order summary */}
        {order && (
          <div className="card p-5 mb-6 text-left">
            <div className="flex items-center gap-2 mb-4">
              <Package size={18} className="text-forest-600" />
              <h3 className="font-semibold text-gray-800 dark:text-slate-200">Resumo do Pedido</h3>
            </div>
            <div className="space-y-2 mb-4">
              {(order.items || []).map(item => (
                <div key={item.id} className="flex justify-between text-sm text-gray-600 dark:text-slate-400">
                  <span>{item.product_name} x{item.quantity}</span>
                  <span>R$ {parseFloat(item.price * item.quantity).toFixed(2).replace('.', ',')}</span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-100 dark:border-slate-800 pt-3 flex justify-between font-bold text-gray-900 dark:text-slate-100">
              <span>Total</span>
              <span>R$ {parseFloat(order.total).toFixed(2).replace('.', ',')}</span>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <Link to="/produtos" className="btn-primary flex-1 justify-center">
            Continuar Comprando <ArrowRight size={16} />
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
