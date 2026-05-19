import { useState } from 'react'
import { useQuery, useQueryClient } from 'react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Edit2, Trash2, X, Upload, Loader2, ImageIcon, PackagePlus } from 'lucide-react'
import { adminAPI, productsAPI, categoriesAPI } from '../../services/api'
import { imageUrl } from '../../utils/image'
import toast from 'react-hot-toast'

const emptyForm = {
  name: '', slug: '', category_id: '', short_description: '', description: '',
  price: '', promotional_price: '', stock: '', weight: '',
  benefits: '', how_to_use: '', ingredients: '',
  is_featured: false, is_bestseller: false,
}

function slugify(str) {
  return str.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-')
}

export default function AdminProducts() {
  const [search, setSearch] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [imageFile, setImageFile] = useState(null)
  const [imagePreview, setImagePreview] = useState(null)
  const [saving, setSaving] = useState(false)
  const [page, setPage] = useState(1)

  // Restock state
  const [restockProduct, setRestockProduct] = useState(null)
  const [restockQty, setRestockQty] = useState('')
  const [restockSaving, setRestockSaving] = useState(false)

  const qc = useQueryClient()

  const { data: categories = [] } = useQuery('categories-admin', () =>
    categoriesAPI.list().then(r => r.data.results || r.data)
  )
  const { data: products, isLoading } = useQuery(
    ['admin-products', search, page],
    () => productsAPI.list({ search, page, ordering: '-created_at' }).then(r => r.data),
    { keepPreviousData: true }
  )

  const openCreate = () => {
    setEditProduct(null); setForm(emptyForm)
    setImageFile(null); setImagePreview(null); setModalOpen(true)
  }

  const openEdit = (product) => {
    setEditProduct(product)
    setForm({
      name: product.name, slug: product.slug,
      category_id: product.category?.id || '',
      short_description: product.short_description || '',
      description: product.description || '',
      price: product.price, promotional_price: product.promotional_price || '',
      stock: product.stock, weight: product.weight || '',
      benefits: product.benefits || '', how_to_use: product.how_to_use || '',
      ingredients: product.ingredients || '',
      is_featured: product.is_featured, is_bestseller: product.is_bestseller,
    })
    setImagePreview(product.image ? imageUrl(product.image) : null)
    setImageFile(null); setModalOpen(true)
  }

  const handleImageChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    setImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const set = (field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm(f => {
      const updated = { ...f, [field]: val }
      if (field === 'name' && !editProduct) updated.slug = slugify(val)
      return updated
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const fd = new FormData()
      // Always mark as active
      fd.append('is_active', 'true')
      Object.entries(form).forEach(([k, v]) => {
        if (v !== '' && v !== null && v !== undefined) fd.append(k, v)
      })
      if (imageFile) fd.append('image', imageFile)

      if (editProduct) {
        await adminAPI.updateProduct(editProduct.slug, fd)
        toast.success('Produto atualizado!')
      } else {
        await adminAPI.createProduct(fd)
        toast.success('Produto criado!')
      }
      qc.invalidateQueries('admin-products')
      qc.invalidateQueries('featured')
      qc.invalidateQueries('products-landing')
      setModalOpen(false)
    } catch (err) {
      const data = err.response?.data
      const msg = data ? Object.values(data).flat()[0] : 'Erro ao salvar produto'
      toast.error(String(msg))
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (product) => {
    if (!confirm(`Excluir "${product.name}"?`)) return
    try {
      await adminAPI.deleteProduct(product.slug)
      qc.invalidateQueries('admin-products')
      toast.success('Produto excluído')
    } catch { toast.error('Erro ao excluir') }
  }

  const handleRestock = async () => {
    const qty = parseInt(restockQty)
    if (!qty || qty <= 0) { toast.error('Informe uma quantidade válida'); return }
    setRestockSaving(true)
    try {
      const fd = new FormData()
      fd.append('stock', restockProduct.stock + qty)
      await adminAPI.updateProduct(restockProduct.slug, fd)
      qc.invalidateQueries('admin-products')
      toast.success(`+${qty} unidades adicionadas ao estoque`)
      setRestockProduct(null); setRestockQty('')
    } catch { toast.error('Erro ao repor estoque') }
    finally { setRestockSaving(false) }
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-3xl font-bold mb-1" style={{ color: 'var(--heading)' }}>Produtos</h1>
          <p className="text-sm" style={{ color: 'var(--text-light)' }}>{products?.count || 0} produtos cadastrados</p>
        </div>
        <button onClick={openCreate} className="btn-primary">
          <Plus size={18} /> Novo Produto
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-light)' }} />
        <input type="text" placeholder="Buscar por nome ou categoria..." value={search}
          onChange={e => { setSearch(e.target.value); setPage(1) }} className="input-field pl-11" />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center h-48">
            <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--nat-bright)' }} />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)', background: 'var(--surface-2)' }}>
                  {['Produto','Categoria','Preço','Estoque','Tags',''].map((h, i) => (
                    <th key={i} className={`text-left px-5 py-3.5 text-xs font-semibold uppercase tracking-wider ${[3,4].includes(i) ? 'hidden sm:table-cell' : ''} ${i === 1 ? 'hidden md:table-cell' : ''}`}
                      style={{ color: 'var(--text-light)' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody style={{ '--divide-color': 'var(--border)' }}>
                {(products?.results || []).map(p => (
                  <motion.tr key={p.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                    className="transition-colors"
                    style={{ borderBottom: '1px solid var(--border)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        {p.image ? (
                          <img src={imageUrl(p.image)} alt={p.name}
                            className="w-10 h-10 object-cover rounded-xl flex-shrink-0"
                            onError={e => { e.target.src = '/placeholder.svg' }} />
                        ) : (
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                            style={{ background: 'var(--nat-pale)' }}>
                            <ImageIcon size={16} style={{ color: 'var(--text-light)' }} />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-medium line-clamp-1" style={{ color: 'var(--text)' }}>{p.name}</p>
                          <p className="text-xs" style={{ color: 'var(--text-light)' }}>{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 hidden md:table-cell">
                      <span className="text-sm" style={{ color: 'var(--text-mid)' }}>{p.category_name || '—'}</span>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-bold" style={{ color: 'var(--text)' }}>
                        R$ {parseFloat(p.active_price || p.price).toFixed(2).replace('.', ',')}
                      </p>
                      {p.promotional_price && (
                        <p className="text-xs line-through" style={{ color: 'var(--text-light)' }}>
                          R$ {parseFloat(p.price).toFixed(2).replace('.', ',')}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-4 hidden sm:table-cell">
                      <span className={`text-sm font-medium ${p.stock <= 5 ? 'text-red-500' : p.stock <= 20 ? 'text-amber-500' : ''}`}
                        style={p.stock > 20 ? { color: 'var(--nat-bright)' } : {}}>
                        {p.stock} un.
                      </span>
                    </td>
                    <td className="px-5 py-4 hidden sm:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {p.is_featured && (
                          <span className="badge text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">Destaque</span>
                        )}
                        {p.is_bestseller && (
                          <span className="badge text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300">+ Vendido</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => { setRestockProduct(p); setRestockQty('') }}
                          className="p-2 rounded-xl transition-colors" title="Repor estoque"
                          style={{ color: 'var(--nat-bright)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <PackagePlus size={15} />
                        </button>
                        <button onClick={() => openEdit(p)}
                          className="p-2 rounded-xl transition-colors text-blue-500"
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(59,130,246,0.1)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <Edit2 size={15} />
                        </button>
                        <button onClick={() => handleDelete(p)}
                          className="p-2 rounded-xl transition-colors text-red-500"
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
            {(products?.results || []).length === 0 && !isLoading && (
              <div className="text-center py-12 text-sm" style={{ color: 'var(--text-light)' }}>
                Nenhum produto encontrado
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {products?.count > 20 && (
        <div className="flex justify-center gap-3 mt-6">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
            className="btn-outline text-sm py-2 px-5 disabled:opacity-40">Anterior</button>
          <span className="text-sm self-center" style={{ color: 'var(--text-light)' }}>
            {page} / {Math.ceil(products.count / 20)}
          </span>
          <button disabled={!products?.next} onClick={() => setPage(p => p + 1)}
            className="btn-outline text-sm py-2 px-5 disabled:opacity-40">Próxima</button>
        </div>
      )}

      {/* ── Restock modal ── */}
      <AnimatePresence>
        {restockProduct && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setRestockProduct(null) }}>
            <motion.div initial={{ scale: 0.92, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.92, y: 16 }}
              className="rounded-2xl shadow-2xl w-full max-w-sm p-6"
              style={{ background: 'var(--surface-card)', border: '1px solid var(--border)' }}>
              <div className="flex items-center justify-between mb-5">
                <h3 className="font-display text-lg" style={{ color: 'var(--heading)' }}>Repor Estoque</h3>
                <button onClick={() => setRestockProduct(null)} className="p-1.5 rounded-lg transition-colors"
                  style={{ color: 'var(--text-light)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <X size={18} />
                </button>
              </div>
              <p className="text-sm mb-1 font-medium line-clamp-1" style={{ color: 'var(--text)' }}>
                {restockProduct.name}
              </p>
              <p className="text-xs mb-5" style={{ color: 'var(--text-light)' }}>
                Estoque atual: <strong style={{ color: 'var(--nat-bright)' }}>{restockProduct.stock} un.</strong>
              </p>
              <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-mid)' }}>
                Quantidade a adicionar
              </label>
              <input type="number" min="1" placeholder="Ex: 50"
                value={restockQty} onChange={e => setRestockQty(e.target.value)}
                className="input-field mb-5"
                onKeyDown={e => e.key === 'Enter' && handleRestock()} />
              <div className="flex gap-3">
                <button onClick={() => setRestockProduct(null)} className="btn-outline flex-1 justify-center">
                  Cancelar
                </button>
                <button onClick={handleRestock} disabled={restockSaving} className="btn-primary flex-1 justify-center">
                  {restockSaving ? <Loader2 size={16} className="animate-spin" /> : <PackagePlus size={16} />}
                  {restockSaving ? 'Salvando...' : 'Adicionar'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Create / Edit modal ── */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            onClick={e => { if (e.target === e.currentTarget) setModalOpen(false) }}>
            <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col"
              style={{ background: 'var(--surface-card)', border: '1px solid var(--border)' }}>

              {/* Header */}
              <div className="flex items-center justify-between p-6 flex-shrink-0"
                style={{ borderBottom: '1px solid var(--border)' }}>
                <h2 className="font-display text-xl" style={{ color: 'var(--heading)' }}>
                  {editProduct ? 'Editar Produto' : 'Novo Produto'}
                </h2>
                <button onClick={() => setModalOpen(false)} className="p-2 rounded-xl transition-colors"
                  style={{ color: 'var(--text-light)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--nat-pale)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-6 space-y-5">

                {/* Image */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'var(--text-mid)' }}>
                    Imagem do Produto
                  </label>
                  <label className="relative cursor-pointer block">
                    <div className={`border-2 border-dashed rounded-xl overflow-hidden transition-colors`}
                      style={{ borderColor: imagePreview ? 'var(--nat-bright)' : 'var(--border)' }}
                      onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--nat-bright)'}
                      onMouseLeave={e => e.currentTarget.style.borderColor = imagePreview ? 'var(--nat-bright)' : 'var(--border)'}>
                      {imagePreview ? (
                        <div className="h-40 flex items-center justify-center bg-gray-50">
                          <img src={imagePreview} alt="preview" className="max-h-40 max-w-full object-contain" />
                        </div>
                      ) : (
                        <div className="h-40 flex flex-col items-center justify-center gap-2"
                          style={{ color: 'var(--text-light)' }}>
                          <Upload size={30} />
                          <p className="text-sm">Clique para upload</p>
                          <p className="text-xs opacity-70">PNG, JPG até 10MB</p>
                        </div>
                      )}
                    </div>
                    <input type="file" accept="image/*" className="sr-only" onChange={handleImageChange} />
                  </label>
                </div>

                {/* Essentials */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>
                      Nome do Produto <span className="text-red-500">*</span>
                    </label>
                    <input className="input-field" value={form.name} onChange={set('name')} required
                      placeholder="Ex: Chá de Erva-Cidreira" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>Categoria</label>
                    <select className="input-field" value={form.category_id} onChange={set('category_id')}>
                      <option value="">Selecionar...</option>
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>Slug</label>
                    <input className="input-field" value={form.slug} onChange={set('slug')} placeholder="cha-erva-cidreira" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>
                      Preço (R$) <span className="text-red-500">*</span>
                    </label>
                    <input type="number" step="0.01" min="0" className="input-field" value={form.price}
                      onChange={set('price')} required placeholder="0,00" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>Preço Promocional</label>
                    <input type="number" step="0.01" min="0" className="input-field" value={form.promotional_price}
                      onChange={set('promotional_price')} placeholder="0,00" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>
                      Estoque <span className="text-red-500">*</span>
                    </label>
                    <input type="number" min="0" className="input-field" value={form.stock}
                      onChange={set('stock')} required placeholder="0" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>Peso (g)</label>
                    <input type="number" step="0.01" className="input-field" value={form.weight}
                      onChange={set('weight')} placeholder="100" />
                  </div>
                </div>

                {/* Optional text fields */}
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>
                    Descrição Curta
                    <span className="ml-1 text-xs opacity-50">(opcional)</span>
                  </label>
                  <input className="input-field" value={form.short_description} onChange={set('short_description')}
                    placeholder="Resumo em 1 frase" maxLength={300} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>
                    Descrição Completa
                    <span className="ml-1 text-xs opacity-50">(opcional)</span>
                  </label>
                  <textarea className="input-field" rows={4} value={form.description} onChange={set('description')}
                    placeholder="Descreva o produto em detalhes..." />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--text-mid)' }}>
                    Benefícios (um por linha)
                    <span className="ml-1 text-xs opacity-50">(opcional)</span>
                  </label>
                  <textarea className="input-field" rows={3} value={form.benefits} onChange={set('benefits')}
                    placeholder={'Melhora a digestão\nReduz inflamações\nRico em antioxidantes'} />
                </div>

                {/* Flags */}
                <div className="flex flex-wrap gap-5 pt-1">
                  {[['is_featured', 'Em Destaque'], ['is_bestseller', 'Mais Vendido']].map(([field, label]) => (
                    <label key={field} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={form[field]} onChange={set(field)}
                        className="w-4 h-4 rounded accent-green-700" />
                      <span className="text-sm font-medium" style={{ color: 'var(--text-mid)' }}>{label}</span>
                    </label>
                  ))}
                </div>
              </form>

              {/* Footer */}
              <div className="p-6 flex gap-3 flex-shrink-0" style={{ borderTop: '1px solid var(--border)' }}>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-outline flex-1 justify-center">
                  Cancelar
                </button>
                <button type="button" onClick={handleSubmit} disabled={saving} className="btn-primary flex-1 justify-center">
                  {saving ? <Loader2 size={18} className="animate-spin" /> : null}
                  {saving ? 'Salvando...' : editProduct ? 'Salvar Alterações' : 'Criar Produto'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
