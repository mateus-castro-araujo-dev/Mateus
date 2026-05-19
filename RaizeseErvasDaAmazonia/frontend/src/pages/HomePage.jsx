import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from 'react-query'
import { Search, SlidersHorizontal, X, ChevronDown, Loader2, Leaf } from 'lucide-react'
import { productsAPI, categoriesAPI } from '../services/api'
import ProductCard from '../components/ui/ProductCard'
import { useSearchParams } from 'react-router-dom'

const SORT_OPTIONS = [
  { value: '-created_at', label: 'Mais Recentes' },
  { value: 'price',       label: 'Menor Preço' },
  { value: '-price',      label: 'Maior Preço' },
  { value: 'name',        label: 'A-Z' },
]

export default function HomePage() {
  const [searchParams] = useSearchParams()
  const [search, setSearch] = useState(searchParams.get('search') || '')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') || '')
  const [sort, setSort] = useState(searchParams.get('ordering') || '-created_at')
  const [page, setPage] = useState(1)

  const { data: categories = [] } = useQuery('categories', () =>
    categoriesAPI.list().then(r => r.data.results || r.data)
  )
  const { data: products, isLoading } = useQuery(
    ['products', search, selectedCategory, sort, page],
    () => productsAPI.list({ search, category: selectedCategory || undefined, ordering: sort, page }).then(r => r.data),
    { keepPreviousData: true }
  )

  const applySearch = useCallback(e => { e.preventDefault(); setPage(1) }, [])
  const clearFilters = () => { setSearch(''); setSelectedCategory(''); setSort('-created_at'); setPage(1) }
  const hasFilters = search || selectedCategory || sort !== '-created_at'

  return (
    <div className="min-h-screen pt-24" style={{ background: 'var(--surface)' }}>
      {/* Header */}
      <div className="py-10" style={{ background: 'var(--nat-pale)', borderBottom: '1px solid var(--border)' }}>
        <div className="max-w-7xl mx-auto px-6 sm:px-8">
          <div className="label-tag mb-4 inline-flex items-center gap-1.5"><Leaf size={12} /> Nossa coleção</div>
          <motion.h1
            initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
            className="font-display text-4xl md:text-5xl mb-2" style={{ color: 'var(--heading)' }}
          >
            Nossos Produtos
          </motion.h1>
          <p className="text-sm" style={{ color: 'var(--text-light)' }}>
            {products?.count ? `${products.count} produtos encontrados` : 'Explore toda a nossa coleção'}
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Search & filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <form onSubmit={applySearch} className="flex-1 flex">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-light)' }} />
              <input type="text" placeholder="Buscar produtos..." value={search}
                onChange={e => setSearch(e.target.value)} className="input-field pl-11 h-12 rounded-r-none" />
            </div>
            <button type="submit"
              className="px-5 h-12 rounded-r-full font-medium text-sm text-white transition-colors"
              style={{ background: 'var(--nat-forest)' }}
              onMouseEnter={e => e.currentTarget.style.background = '#2d6a35'}
              onMouseLeave={e => e.currentTarget.style.background = 'var(--nat-forest)'}
            >
              Buscar
            </button>
          </form>

          <button onClick={() => setFiltersOpen(v => !v)}
            className="flex items-center gap-2 px-4 h-12 rounded-full border-2 font-medium text-sm transition-all"
            style={{
              borderColor: filtersOpen || hasFilters ? 'var(--nat-bright)' : 'var(--nat-light)',
              background: filtersOpen || hasFilters ? 'var(--nat-pale)' : 'transparent',
              color: 'var(--text-mid)',
            }}
          >
            <SlidersHorizontal size={15} /> Filtros
            {hasFilters && <span className="w-2 h-2 rounded-full" style={{ background: 'var(--nat-bright)' }} />}
          </button>

          <div className="relative">
            <select value={sort} onChange={e => { setSort(e.target.value); setPage(1) }}
              className="input-field h-12 pr-10 appearance-none cursor-pointer rounded-full">
              {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-light)' }} />
          </div>
        </div>

        {/* Filters panel */}
        <AnimatePresence>
          {filtersOpen && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }} className="overflow-hidden mb-6">
              <div className="card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-display text-base" style={{ color: 'var(--heading)' }}>Filtrar por Categoria</h3>
                  {hasFilters && (
                    <button onClick={clearFilters} className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1">
                      <X size={12} /> Limpar filtros
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => { setSelectedCategory(''); setPage(1) }}
                    className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                    style={{ background: !selectedCategory ? 'var(--nat-forest)' : 'var(--nat-pale)', color: !selectedCategory ? '#fff' : 'var(--nat-bright)' }}>
                    Todos
                  </button>
                  {categories.map(cat => (
                    <button key={cat.id} onClick={() => { setSelectedCategory(cat.id); setPage(1) }}
                      className="px-4 py-2 rounded-full text-sm font-medium transition-all"
                      style={{ background: selectedCategory == cat.id ? 'var(--nat-forest)' : 'var(--nat-pale)', color: selectedCategory == cat.id ? '#fff' : 'var(--nat-bright)' }}>
                      {cat.icon} {cat.name}
                      <span className="ml-1.5 text-xs opacity-60">({cat.product_count})</span>
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="w-8 h-8 animate-spin" style={{ color: 'var(--nat-bright)' }} />
          </div>
        ) : products?.results?.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-24">
            <div className="flex justify-center mb-4 text-forest-300"><Leaf size={56} /></div>
            <h3 className="font-display text-2xl mb-2" style={{ color: 'var(--heading)' }}>Nenhum produto encontrado</h3>
            <p className="text-sm mb-6" style={{ color: 'var(--text-light)' }}>Tente ajustar os filtros de busca</p>
            <button onClick={clearFilters} className="btn-primary">Limpar filtros</button>
          </motion.div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 sm:gap-5">
              {(products?.results || []).map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
            {products?.count > 20 && (
              <div className="flex items-center justify-center gap-3 mt-12">
                <button disabled={page === 1} onClick={() => setPage(p => p - 1)}
                  className="btn-outline text-sm py-2 px-5 disabled:opacity-40 disabled:cursor-not-allowed">Anterior</button>
                <span className="text-sm" style={{ color: 'var(--text-light)' }}>
                  Página {page} de {Math.ceil(products.count / 20)}
                </span>
                <button disabled={!products.next} onClick={() => setPage(p => p + 1)}
                  className="btn-outline text-sm py-2 px-5 disabled:opacity-40 disabled:cursor-not-allowed">Próxima</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
