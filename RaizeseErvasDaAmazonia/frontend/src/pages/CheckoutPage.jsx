import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from 'react-query'
import { useNavigate } from 'react-router-dom'
import { MapPin, CreditCard, QrCode, FileText, Check, Plus, Loader2, Store, Truck, Copy, CheckCheck, MessageCircle } from 'lucide-react'
import { addressesAPI, ordersAPI } from '../services/api'
import { useCart } from '../context/CartContext'
import { imageUrl } from '../utils/image'
import toast from 'react-hot-toast'

const PIX_KEY = '(86) 99469-7376'
const PIX_NAME = 'Raízes e Ervas da Amazônia'

const PAYMENT_METHODS = [
  { id: 'pix', label: 'PIX', icon: QrCode, desc: 'Desconto de 5% à vista' },
  { id: 'credit_card', label: 'Cartão de Crédito', icon: CreditCard, desc: '' },
  { id: 'debit_card', label: 'Cartão de Débito', icon: CreditCard, desc: 'Débito à vista' },
  { id: 'boleto', label: 'Boleto Bancário', icon: FileText, desc: 'Vence em 3 dias úteis' },
]

export default function CheckoutPage() {
  const { cart, fetchCart } = useCart()
  const navigate = useNavigate()
  const [deliveryType, setDeliveryType] = useState('delivery')
  const [store, setStore] = useState('')
  const [selectedAddress, setSelectedAddress] = useState(null)
  const [paymentMethod, setPaymentMethod] = useState('pix')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const [showAddAddress, setShowAddAddress] = useState(false)
  const [newAddress, setNewAddress] = useState({ label: 'Casa', cep: '', street: '', number: '', complement: '', neighborhood: '', city: '', state: '' })
  const [copied, setCopied] = useState(false)

  const { data: addresses = [], refetch: refetchAddresses } = useQuery(
    'addresses',
    () => addressesAPI.list().then(r => r.data.results || r.data),
    {
      onSuccess: (data) => {
        if (data.length > 0 && !selectedAddress) {
          const def = data.find(a => a.is_default) || data[0]
          setSelectedAddress(def.id)
        }
      }
    }
  )

  const handleAddAddress = async (e) => {
    e.preventDefault()
    try {
      const { data } = await addressesAPI.create(newAddress)
      setSelectedAddress(data.id)
      setShowAddAddress(false)
      refetchAddresses()
      toast.success('Endereço adicionado!')
    } catch {
      toast.error('Erro ao salvar endereço')
    }
  }

  const handleCopyPix = () => {
    navigator.clipboard.writeText(PIX_KEY)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Chave PIX copiada!')
  }

  const handleCheckout = async () => {
    if (!store) { toast.error('Selecione a loja de origem'); return }
    if (deliveryType === 'delivery' && !selectedAddress) {
      toast.error('Selecione um endereço de entrega')
      return
    }
    setLoading(true)
    try {
      const payload = {
        delivery_type: deliveryType,
        store,
        payment_method: paymentMethod,
        notes,
        ...(deliveryType === 'delivery' && { address_id: selectedAddress }),
      }
      const { data: order } = await ordersAPI.checkout(payload)
      await fetchCart()
      navigate(`/pedido/${order.id}`)
      toast.success('Pedido enviado com sucesso! 🎉')
    } catch (e) {
      toast.error(e.response?.data?.error || 'Erro ao finalizar pedido')
    } finally {
      setLoading(false)
    }
  }

  const total = parseFloat(cart.total)

  return (
    <div className="min-h-screen pt-24 bg-white dark:bg-[#0a0f0d]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <h1 className="font-display text-3xl font-bold text-gray-900 dark:text-slate-100 mb-10">
          Finalizar Compra
        </h1>

        <div className="grid lg:grid-cols-5 gap-8">
          <div className="lg:col-span-3 space-y-8">

            {/* Store Selection */}
            <section>
              <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-slate-200 flex items-center gap-2 mb-5">
                <Store size={20} className="text-forest-600" /> Loja de Origem
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'parnaiba', label: 'Parnaíba', desc: 'Parnaíba - PI' },
                  { id: 'fortaleza', label: 'Fortaleza', desc: 'Fortaleza - CE' },
                ].map(({ id, label, desc }) => (
                  <label key={id} className={`flex flex-col gap-1.5 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    store === id
                      ? 'border-forest-600 bg-forest-50 dark:bg-slate-800/40'
                      : 'border-gray-200 dark:border-slate-800 hover:border-forest-400'
                  }`}>
                    <input type="radio" name="store" value={id} checked={store === id}
                      onChange={() => setStore(id)} className="sr-only" />
                    <div className="flex items-center gap-2">
                      <MapPin size={16} className={store === id ? 'text-forest-600' : 'text-gray-400'} />
                      <span className="font-semibold text-sm text-gray-800 dark:text-slate-200">{label}</span>
                      {store === id && <Check size={14} className="ml-auto text-forest-600" />}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{desc}</p>
                  </label>
                ))}
              </div>
            </section>

            {/* Delivery Type */}
            <section>
              <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-slate-200 flex items-center gap-2 mb-5">
                <Truck size={20} className="text-forest-600" /> Forma de Recebimento
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'delivery', label: 'Delivery', icon: Truck, desc: 'Entrega no seu endereço' },
                  { id: 'pickup', label: 'Retirar na loja', icon: Store, desc: 'Retire pessoalmente' },
                ].map(({ id, label, icon: Icon, desc }) => (
                  <label key={id} className={`flex flex-col gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    deliveryType === id
                      ? 'border-forest-600 bg-forest-50 dark:bg-slate-800/40'
                      : 'border-gray-200 dark:border-slate-800 hover:border-forest-400'
                  }`}>
                    <input type="radio" name="delivery_type" value={id} checked={deliveryType === id}
                      onChange={() => setDeliveryType(id)} className="sr-only" />
                    <div className="flex items-center gap-2">
                      <Icon size={18} className={deliveryType === id ? 'text-forest-600' : 'text-gray-400'} />
                      <span className="font-medium text-sm text-gray-800 dark:text-slate-200">{label}</span>
                      {deliveryType === id && <Check size={14} className="ml-auto text-forest-600" />}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{desc}</p>
                  </label>
                ))}
              </div>
            </section>

            {/* Delivery Address — só aparece se for delivery */}
            <AnimatePresence>
              {deliveryType === 'delivery' && (
                <motion.section
                  key="address"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-slate-200 flex items-center gap-2 mb-5">
                    <MapPin size={20} className="text-forest-600" /> Endereço de Entrega
                  </h2>
                  <div className="space-y-3">
                    {addresses.map(addr => (
                      <label key={addr.id} className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                        selectedAddress === addr.id
                          ? 'border-forest-600 bg-forest-50 dark:bg-slate-800/40'
                          : 'border-gray-200 dark:border-slate-800 hover:border-forest-400'
                      }`}>
                        <input type="radio" name="address" value={addr.id} checked={selectedAddress === addr.id}
                          onChange={() => setSelectedAddress(addr.id)} className="mt-1 accent-forest-600" />
                        <div>
                          <p className="font-semibold text-gray-800 dark:text-slate-200 text-sm mb-0.5">{addr.label}</p>
                          <p className="text-sm text-gray-500 dark:text-slate-400">
                            {addr.street}, {addr.number}{addr.complement ? `, ${addr.complement}` : ''} — {addr.neighborhood}
                          </p>
                          <p className="text-sm text-gray-500 dark:text-slate-400">{addr.city} – {addr.state} | CEP {addr.cep}</p>
                        </div>
                        {addr.is_default && (
                          <span className="ml-auto badge bg-forest-100 dark:bg-slate-800 text-forest-700 dark:text-forest-400 text-xs">Padrão</span>
                        )}
                      </label>
                    ))}

                    <button onClick={() => setShowAddAddress(v => !v)}
                      className="w-full p-4 rounded-2xl border-2 border-dashed border-forest-300 dark:border-slate-700 text-forest-600 dark:text-forest-400 hover:bg-forest-50 dark:hover:bg-slate-800/40 flex items-center justify-center gap-2 transition-colors text-sm font-medium">
                      <Plus size={18} /> Adicionar novo endereço
                    </button>
                  </div>

                  <AnimatePresence>
                    {showAddAddress && (
                      <motion.form
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        onSubmit={handleAddAddress}
                        className="overflow-hidden mt-4 card p-5 space-y-3"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <input className="input-field" placeholder="Rótulo (ex: Casa)" value={newAddress.label}
                            onChange={e => setNewAddress(p => ({ ...p, label: e.target.value }))} />
                          <input className="input-field" placeholder="CEP" value={newAddress.cep}
                            onChange={e => setNewAddress(p => ({ ...p, cep: e.target.value }))} required />
                        </div>
                        <input className="input-field" placeholder="Rua / Avenida" value={newAddress.street}
                          onChange={e => setNewAddress(p => ({ ...p, street: e.target.value }))} required />
                        <div className="grid grid-cols-2 gap-3">
                          <input className="input-field" placeholder="Número" value={newAddress.number}
                            onChange={e => setNewAddress(p => ({ ...p, number: e.target.value }))} required />
                          <input className="input-field" placeholder="Complemento" value={newAddress.complement}
                            onChange={e => setNewAddress(p => ({ ...p, complement: e.target.value }))} />
                        </div>
                        <input className="input-field" placeholder="Bairro" value={newAddress.neighborhood}
                          onChange={e => setNewAddress(p => ({ ...p, neighborhood: e.target.value }))} required />
                        <div className="grid grid-cols-3 gap-3">
                          <div className="col-span-2">
                            <input className="input-field" placeholder="Cidade" value={newAddress.city}
                              onChange={e => setNewAddress(p => ({ ...p, city: e.target.value }))} required />
                          </div>
                          <input className="input-field" placeholder="UF" maxLength={2} value={newAddress.state}
                            onChange={e => setNewAddress(p => ({ ...p, state: e.target.value.toUpperCase() }))} required />
                        </div>
                        <div className="flex gap-3">
                          <button type="submit" className="btn-primary flex-1 justify-center">Salvar Endereço</button>
                          <button type="button" onClick={() => setShowAddAddress(false)} className="btn-secondary px-4">Cancelar</button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </motion.section>
              )}
            </AnimatePresence>

            {/* Payment Method */}
            <section>
              <h2 className="font-display text-xl font-semibold text-gray-800 dark:text-slate-200 flex items-center gap-2 mb-5">
                <CreditCard size={20} className="text-forest-600" /> Forma de Pagamento
              </h2>
              <div className="grid grid-cols-2 gap-3">
                {PAYMENT_METHODS.map(({ id, label, icon: Icon, desc }) => (
                  <label key={id} className={`flex flex-col gap-2 p-4 rounded-2xl border-2 cursor-pointer transition-all ${
                    paymentMethod === id
                      ? 'border-forest-600 bg-forest-50 dark:bg-slate-800/40'
                      : 'border-gray-200 dark:border-slate-800 hover:border-forest-400'
                  }`}>
                    <input type="radio" name="payment" value={id} checked={paymentMethod === id}
                      onChange={() => setPaymentMethod(id)} className="sr-only" />
                    <div className="flex items-center gap-2">
                      <Icon size={18} className={paymentMethod === id ? 'text-forest-600' : 'text-gray-400'} />
                      <span className="font-medium text-sm text-gray-800 dark:text-slate-200">{label}</span>
                      {paymentMethod === id && <Check size={14} className="ml-auto text-forest-600" />}
                    </div>
                    <p className="text-xs text-gray-500 dark:text-slate-400">{desc}</p>
                  </label>
                ))}
              </div>

              {/* PIX info box */}
              <AnimatePresence>
                {paymentMethod === 'pix' && (
                  <motion.div
                    key="pix-box"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    className="mt-4 rounded-2xl p-4 flex items-center justify-between gap-4"
                    style={{ background: 'var(--surface-card)', border: '1px solid var(--border)' }}
                  >
                    <div>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mb-0.5">Chave PIX (Telefone)</p>
                      <p className="font-semibold text-gray-900 dark:text-slate-100 text-sm">{PIX_KEY}</p>
                      <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">{PIX_NAME}</p>
                    </div>
                    <button onClick={handleCopyPix}
                      className="flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl transition-colors"
                      style={{ background: copied ? 'var(--nat-forest)' : 'var(--nat-bright)', color: 'white' }}>
                      {copied ? <CheckCheck size={14} /> : <Copy size={14} />}
                      {copied ? 'Copiado!' : 'Copiar'}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </section>

            {/* Notes */}
            <section>
              <label className="block font-medium text-sm text-gray-700 dark:text-slate-300 mb-2">
                Observações (opcional)
              </label>
              <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
                placeholder="Instruções especiais ou observações sobre o pedido..."
                className="input-field resize-none" />
            </section>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-2">
            <div className="card p-6 sticky top-28">
              <h3 className="font-display text-xl font-bold text-gray-900 dark:text-slate-100 mb-5">Resumo</h3>
              <div className="space-y-3 mb-4">
                {cart.items.map(item => (
                  <div key={item.id} className="flex items-center gap-3">
                    <img src={imageUrl(item.product.image)} alt={item.product.name}
                      className="w-12 h-12 object-cover rounded-xl flex-shrink-0"
                      onError={e => { e.target.src = '/placeholder.svg' }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-800 dark:text-slate-200 line-clamp-1">{item.product.name}</p>
                      <p className="text-xs text-gray-400">x{item.quantity}</p>
                    </div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-slate-200 flex-shrink-0">
                      R$ {parseFloat(item.subtotal).toFixed(2).replace('.', ',')}
                    </p>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-100 dark:border-slate-800 pt-4 mb-5">
                <div className="flex justify-between font-bold text-gray-900 dark:text-slate-100 pt-2">
                  <span>Total</span>
                  <span className="font-display text-xl text-forest-800 dark:text-forest-400">
                    R$ {total.toFixed(2).replace('.', ',')}
                  </span>
                </div>
              </div>
              <motion.button whileTap={{ scale: 0.97 }} onClick={handleCheckout} disabled={loading}
                className="btn-primary w-full justify-center text-base py-4">
                {loading ? <Loader2 size={20} className="animate-spin" /> : <Check size={20} />}
                {loading ? 'Enviando...' : 'Enviar Pedido'}
              </motion.button>

              <a href="https://wa.me/5586994697376" target="_blank" rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3 rounded-2xl text-sm font-medium transition-colors mt-3"
                style={{ background: '#25D366', color: '#fff' }}>
                <MessageCircle size={18} />
                Falar com a loja
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
