import { useEffect, useRef } from 'react'
import { motion, useInView } from 'framer-motion'
import { Link } from 'react-router-dom'
import { useQuery } from 'react-query'
import { productsAPI, categoriesAPI } from '../services/api'
import { useCart } from '../context/CartContext'
import { useFavorites } from '../context/FavoritesContext'
import { imageUrl } from '../utils/image'
import {
  TeaBag, Drop, Plant, Pill, Flower, Grains, Jar, Flask,
  Leaf, ShoppingBag, Sparkle, Wind, Heart,
  UserCircle, MapPin,
} from '@phosphor-icons/react'

/* ─── mapa slug → componente Phosphor (duotone) ─── */
const CAT_ICONS = {
  tea:    <TeaBag   size={42} weight="duotone" />,
  drops:  <Drop     size={42} weight="duotone" />,
  plant:  <Plant    size={42} weight="duotone" />,
  pill:   <Pill     size={42} weight="duotone" />,
  flower: <Flower   size={42} weight="duotone" />,
  grain:  <Grains   size={42} weight="duotone" />,
  honey:  <Jar      size={42} weight="duotone" />,
  flask:  <Flask    size={42} weight="duotone" />,
  // fallbacks para outros slugs ou ícone vazio
  leaf:   <Leaf     size={42} weight="duotone" />,
  beauty: <Sparkle  size={42} weight="duotone" />,
  sleep:  <Wind     size={42} weight="duotone" />,
  health: <Heart    size={42} weight="duotone" />,
  outros: <ShoppingBag size={42} weight="duotone" />,
}
function CatIcon({ slug, size = 42 }) {
  const el = CAT_ICONS[slug]
  if (el) return el
  return <Leaf size={size} weight="duotone" />
}

/* ─── Botanical canvas ─── */
function BotanicalCanvas() {
  const canvasRef = useRef(null)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let W, H, stems, veins, gridH, hexes, dots, raf
    const CA = 'rgba(74,158,86,', CB = 'rgba(26,60,31,', CC = 'rgba(125,191,106,', CD = 'rgba(168,216,174,'
    const rand = (a, b) => a + Math.random() * (b - a)

    function build() {
      const mobile = W < 768
      stems = Array.from({ length: mobile ? 5 : 18 }, (_, i) => ({
        x: (W / (mobile ? 4 : 17)) * i + rand(-50, 50), speed: rand(0.00025, 0.00055),
        phase: rand(0, Math.PI * 2), amp: rand(55, 120),
        alpha: rand(0.18, 0.34), width: rand(1.0, 2.0),
        color: Math.random() > 0.5 ? CA : CB, segs: Math.floor(rand(7, 14)),
      }))
      veins = Array.from({ length: mobile ? 2 : 9 }, () => ({
        sx: rand(0, W), sy: -80, angle: rand(Math.PI / 7, Math.PI / 3),
        speed: rand(0.0002, 0.00035), phase: rand(0, Math.PI * 2),
        amp: rand(30, 75), alpha: rand(0.14, 0.26),
        width: rand(0.8, 1.5), color: Math.random() > 0.45 ? CA : CB, len: H + 120,
      }))
      gridH = Array.from({ length: 9 }, (_, i) => ({
        y: (H / 8) * i, speed: rand(0.0001, 0.00022),
        phase: rand(0, Math.PI * 2), amp: rand(8, 22),
        alpha: rand(0.09, 0.16), color: Math.random() > 0.4 ? CA : CD,
      }))
      hexes = []
      const hs = 80, hcols = Math.ceil(W / (hs * 1.73)) + 2, hrows = Math.ceil(H / (hs * 1.5)) + 2
      for (let r = 0; r < hrows; r++)
        for (let c = 0; c < hcols; c++) {
          const off = c % 2 === 0 ? 0 : hs * 0.75
          hexes.push({ cx: c * hs * 1.73 - hs, cy: r * hs * 1.5 + off - hs, size: hs, alpha: rand(0.07, 0.13), phase: rand(0, Math.PI * 2), speed: rand(0.0002, 0.0005) })
        }
      dots = Array.from({ length: 65 }, () => ({
        x: rand(0, W), y: rand(0, H), r: rand(1.5, 3.5),
        sx: rand(-0.14, 0.14), sy: rand(-0.18, -0.05),
        alpha: rand(0.18, 0.40), phase: rand(0, Math.PI * 2),
      }))
    }

    function resize() {
      const newW = window.innerWidth
      // No mobile, scroll esconde/mostra a barra do browser e dispara resize só na altura.
      // Só reconstrói se a LARGURA mudou (rotação real) ou é a primeira chamada.
      if (W !== undefined && newW === W) return
      W = canvas.width = newW
      H = canvas.height = window.innerHeight
      build()
    }

    function drawStem(s, t) {
      ctx.beginPath(); ctx.lineWidth = s.width; ctx.strokeStyle = s.color + s.alpha + ')'
      const sh = H / s.segs; ctx.moveTo(s.x, 0)
      for (let i = 1; i <= s.segs; i++) {
        const y = i * sh, wave = Math.sin(t * s.speed + s.phase + i * 0.65) * s.amp
        ctx.bezierCurveTo(s.x + wave * 0.5, y - sh * 0.65, s.x + wave, y - sh * 0.3, s.x + wave, y)
        if (i % 2 === 1) {
          const dir = i % 4 === 1 ? 1 : -1
          ctx.moveTo(s.x + wave, y)
          ctx.quadraticCurveTo(s.x + wave + dir * 30, y - 16, s.x + wave + dir * 50, y - 6)
          ctx.moveTo(s.x + wave, y)
        }
      }
      ctx.stroke()
    }

    function drawVein(v, t) {
      ctx.beginPath(); ctx.lineWidth = v.width; ctx.strokeStyle = v.color + v.alpha + ')'
      const dx = Math.cos(v.angle), dy = Math.sin(v.angle), perp = v.angle + Math.PI / 2
      ctx.moveTo(v.sx, v.sy)
      for (let i = 1; i <= 60; i++) {
        const p = i / 60, d = p * v.len, w = Math.sin(t * v.speed + v.phase + p * 6) * v.amp
        ctx.lineTo(v.sx + dx * d + Math.cos(perp) * w, v.sy + dy * d + Math.sin(perp) * w)
      }
      ctx.stroke()
    }

    function drawGridH(g, t) {
      ctx.beginPath(); ctx.lineWidth = 0.6; ctx.strokeStyle = g.color + g.alpha + ')'
      ctx.moveTo(0, g.y)
      for (let i = 1; i <= 80; i++)
        ctx.lineTo((W / 80) * i, g.y + Math.sin(t * g.speed + g.phase + i * 0.28) * g.amp)
      ctx.stroke()
    }

    function drawHex(h, t) {
      const pulse = Math.sin(t * h.speed + h.phase) * 0.35 + 0.65
      ctx.beginPath(); ctx.lineWidth = 0.8; ctx.strokeStyle = CA + (h.alpha * pulse) + ')'
      for (let a = 0; a < 6; a++) {
        const ang = (Math.PI / 3) * a - Math.PI / 6
        const px = h.cx + h.size * Math.cos(ang), py = h.cy + h.size * Math.sin(ang)
        a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
      }
      ctx.closePath(); ctx.stroke()
    }

    function frame(t) {
      ctx.clearRect(0, 0, W, H)
      hexes.forEach(h => drawHex(h, t))
      gridH.forEach(g => drawGridH(g, t))
      veins.forEach(v => drawVein(v, t))
      stems.forEach(s => drawStem(s, t))
      dots.forEach(d => {
        d.x += d.sx; d.y += d.sy
        if (d.y < -6) { d.y = H + 6; d.x = rand(0, W) }
        if (d.x < -6 || d.x > W + 6) d.x = rand(0, W)
        const tw = Math.sin(t * 0.0009 + d.phase) * 0.4 + 0.6
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2)
        ctx.fillStyle = CC + (d.alpha * tw) + ')'; ctx.fill()
      })
      raf = requestAnimationFrame(frame)
    }

    window.addEventListener('resize', resize)
    resize(); raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize) }
  }, [])

  return <canvas ref={canvasRef} className="fixed left-0 top-0 w-full pointer-events-none" style={{ zIndex: 0, height: '100vh' }} />
}

/* ─── Marquee ─── */
const herbs = ['Chimichurri','Limão Pepper','Tempero do Chef','Tempero Ana Maria','Salsa, Cebola e Alho','Alho Frito','Alho Granulado','Cebola em Pó','Páprica Doce','Páprica Picante','Colorau','Cominho']
function Marquee() {
  const items = [...herbs, ...herbs]
  return (
    <div className="overflow-hidden py-3.5 relative z-10" style={{ background: 'var(--nat-forest)' }}>
      <div className="flex gap-10 whitespace-nowrap animate-marquee" style={{ width: 'max-content' }}>
        {items.map((h, i) => (
          <span key={i} className="font-display text-sm italic flex items-center gap-3" style={{ color: 'rgba(255, 255, 255, 0.9)' }}>
            {h} <span style={{ color: 'var(--nat-accent)' }}>✦</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ─── FadeUp ─── */
function FadeUp({ children, delay = 0, className = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div ref={ref} className={className} initial={{ opacity: 0, y: 24 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.6, delay }}>
      {children}
    </motion.div>
  )
}

/* ─── CatCard ─── */
function CatCard({ icon, name, count }) {
  return (
    <div
      className="h-full rounded-2xl overflow-hidden text-center py-7 px-4 cursor-pointer transition-all duration-300 hover:-translate-y-1 group"
      style={{ background: 'var(--surface-card)', border: '1px solid var(--border)', boxShadow: '0 4px 18px rgba(26,60,31,0.13), 0 1px 4px rgba(26,60,31,0.07)' }}
      onMouseEnter={e => {
        e.currentTarget.style.boxShadow = '0 16px 40px rgba(26,60,31,0.22), 0 2px 8px rgba(26,60,31,0.1)'
        e.currentTarget.style.borderColor = 'var(--nat-bright)'
      }}
      onMouseLeave={e => {
        e.currentTarget.style.boxShadow = '0 4px 18px rgba(26,60,31,0.13), 0 1px 4px rgba(26,60,31,0.07)'
        e.currentTarget.style.borderColor = 'var(--border)'
      }}
    >
      <div className="flex justify-center mb-3 transition-transform duration-300 group-hover:scale-110"
        style={{ color: 'var(--nat-bright)' }}>
        <CatIcon slug={icon} />
      </div>
      <p className="font-display text-base mb-1" style={{ color: 'var(--heading)' }}>{name}</p>
      <p className="text-xs" style={{ color: 'var(--text-light)' }}>{count}</p>
    </div>
  )
}

/* ─── Pick card (horizontal scroll) ─── */
const PICK_GRADIENTS = [
  'linear-gradient(135deg,#c8e6c9,#e8f5e9)',
  'linear-gradient(135deg,#dcedc8,#f1f8e9)',
  'linear-gradient(135deg,#b2dfdb,#e0f2f1)',
  'linear-gradient(135deg,#d4e6b5,#ecf4de)',
  'linear-gradient(135deg,#c5e1a5,#dcedc8)',
  'linear-gradient(135deg,#a5d6a7,#c8e6c9)',
]

function PickCard({ product, index }) {
  const { addToCart, loading } = useCart()
  const { toggle, isFavorite } = useFavorites()
  const liked = isFavorite(product.id)
  const price = parseFloat(product.active_price || product.price)
  const bg = PICK_GRADIENTS[index % PICK_GRADIENTS.length]

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.45, delay: index * 0.06 }}
      className="flex-shrink-0 rounded-2xl overflow-hidden transition-all duration-300 cursor-default group hover:-translate-y-1"
      style={{ width: 'clamp(150px, 38vw, 220px)', background: 'var(--surface-card)', border: '1px solid var(--border)', boxShadow: '0 4px 18px rgba(26,60,31,0.13), 0 1px 4px rgba(26,60,31,0.07)' }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = '0 20px 50px rgba(26,60,31,0.22), 0 2px 8px rgba(26,60,31,0.1)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = '0 4px 18px rgba(26,60,31,0.13), 0 1px 4px rgba(26,60,31,0.07)'}
    >
      {/* Image area */}
      <Link to={`/produto/${product.slug}`} style={{ textDecoration: 'none' }}>
        <div className="relative overflow-hidden" style={{ height: 'clamp(140px, 38vw, 220px)', background: bg }}>
          {product.image ? (
            <img src={imageUrl(product.image)} alt={product.name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              onError={e => { e.target.style.display = 'none' }} />
          ) : (
            <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--nat-mid)' }}><Leaf size={48} weight="duotone" /></div>
          )}
          {/* gradient overlay */}
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(circle at center, transparent 40%, rgba(255,255,255,0.3))' }} />
          {/* badges */}
          {(product.is_featured || product.is_bestseller) && (
            <div className="absolute top-2.5 left-2.5">
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white"
                style={{ background: 'var(--nat-forest)' }}>
                {product.is_bestseller ? 'Mais Vendido' : 'Destaque'}
              </span>
            </div>
          )}
        </div>
      </Link>

      {/* Body */}
      <div className="p-4">
        <p className="text-[10px] font-medium tracking-widest uppercase mb-1" style={{ color: 'var(--text-light)' }}>
          {product.category_name || 'Produto Natural'}
        </p>
        <Link to={`/produto/${product.slug}`} style={{ textDecoration: 'none' }}>
          <p className="font-display text-base leading-snug mb-1 line-clamp-2 hover:opacity-75 transition-opacity"
            style={{ color: 'var(--heading)', fontWeight: 600 }}>
            {product.name}
          </p>
        </Link>
        <p className="text-xs leading-relaxed mb-3 line-clamp-2" style={{ color: 'var(--text-light)', minHeight: '2.5rem' }}>
          {product.short_description || ''}
        </p>
        <div className="flex items-center justify-between mt-auto pt-2" style={{ borderTop: '1px solid var(--border)' }}>
          <div>
            <p className="font-display text-lg font-bold" style={{ color: 'var(--heading)' }}>
              R$ {price.toFixed(2).replace('.', ',')}
            </p>
            {product.promotional_price && (
              <p className="text-[10px] line-through" style={{ color: 'var(--text-light)' }}>
                R$ {parseFloat(product.price).toFixed(2).replace('.', ',')}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => toggle(product)}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-all duration-200 flex-shrink-0"
              style={{ background: liked ? '#fee2e2' : 'var(--nat-pale)', color: liked ? '#e53e3e' : 'var(--text-light)' }}
              title={liked ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            >
              <Heart size={14} weight={liked ? 'fill' : 'regular'} />
            </button>
            <button
              onClick={() => addToCart(product.id)}
              disabled={loading || product.stock === 0}
              className="w-8 h-8 rounded-full flex items-center justify-center text-white transition-all duration-200 flex-shrink-0 text-base font-bold"
              style={{ background: product.stock === 0 ? 'var(--nat-pale)' : 'var(--nat-forest)', color: product.stock === 0 ? 'var(--text-light)' : '#fff' }}
              onMouseEnter={e => { if (product.stock > 0) e.currentTarget.style.background = 'var(--nat-bright)' }}
              onMouseLeave={e => { if (product.stock > 0) e.currentTarget.style.background = 'var(--nat-forest)' }}
              title={product.stock === 0 ? 'Esgotado' : 'Adicionar à cesta'}
            >
              {product.stock === 0 ? '×' : '+'}
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

/* ─── StepBlock ─── */
function StepBlock({ num, title, desc, delay }) {
  return (
    <FadeUp delay={delay}>
      <div className="flex flex-col gap-3">
        <div className="font-display text-5xl font-bold italic" style={{ color: 'rgba(255,255,255,0.25)', lineHeight: 1 }}>{num}</div>
        <div className="w-10 h-px" style={{ background: 'rgba(125,191,106,0.3)' }} />
        <h4 className="text-sm font-semibold text-white" style={{ fontFamily: 'DM Sans, sans-serif' }}>{title}</h4>
        <p className="text-sm leading-relaxed" style={{ color: 'rgba(255,255,255,0.7)' }}>{desc}</p>
      </div>
    </FadeUp>
  )
}

const STATIC_CATS = [
  { icon: 'sleep',  name: 'Sono & Relaxamento', count: '28 produtos' },
  { icon: 'health', name: 'Energia & Foco',      count: '34 produtos' },
  { icon: 'pill',   name: 'Imunidade',            count: '22 produtos' },
  { icon: 'flower', name: 'Beleza Natural',        count: '19 produtos' },
  { icon: 'tea',    name: 'Ervas & Chás',          count: '200+ espécies' },
  { icon: 'outros', name: 'Outros',                count: 'Ver mais' },
]

const REVIEWS = [
  { stars: 5, text: '"O Chimichurri daqui é incrível! Uso em tudo, da carne ao frango. Nunca mais comprei de outro lugar."', name: 'Cliente Parnaíba', loc: 'Parnaíba – PI', initials: 'CP', color: '#15803d' },
  { stars: 5, text: '"Pedi pelo WhatsApp e chegou rapidinho. O Tempero do Chef transformou minha cozinha!"', name: 'Cliente Fortaleza', loc: 'Fortaleza – CE', initials: 'CF', color: '#166534' },
  { stars: 5, text: '"A páprica picante é de outro nível. Produto de qualidade, fresquinho e com ótimo preço."', name: 'Cliente Delivery', loc: 'Parnaíba – PI', initials: 'CD', color: '#14532d' },
  { stars: 5, text: '"Melhor delivery de temperos naturais da região. Recomendo muito para toda a família!"', name: 'Cliente Delivery', loc: 'Fortaleza – CE', initials: 'CD', color: '#16a34a' },
]

export default function LandingPage() {
  /* Always fetch ALL active products for landing display */
  const { data: allProductsData } = useQuery('products-landing',
    () => productsAPI.list({ ordering: '-created_at', is_active: true }).then(r => r.data)
  )
  const allProducts = allProductsData?.results || allProductsData || []

  /* Sort: featured first, then bestseller, then the rest */
  const sortedProducts = [
    ...allProducts.filter(p => p.is_featured),
    ...allProducts.filter(p => !p.is_featured && p.is_bestseller),
    ...allProducts.filter(p => !p.is_featured && !p.is_bestseller),
  ]

  const { data: categories = [] } = useQuery('categories', () => categoriesAPI.list().then(r => r.data))

  const cats = (categories.results || categories).length > 0
    ? (categories.results || categories).slice(0, 5).map(c => ({
        icon: c.icon || 'leaf', name: c.name, count: `${c.product_count} produtos`, id: c.id,
      }))
    : STATIC_CATS

  return (
    <div style={{ background: 'var(--surface)', color: 'var(--text)' }}>
      <BotanicalCanvas />

      {/* ══ HERO — split: texto ← | → coluna de produtos ══ */}
      <section className="min-h-screen relative z-10 flex items-center">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'rgba(250,253,249,0.18)' }} />

        <div className="w-full max-w-7xl mx-auto px-6 sm:px-10 lg:px-16 pt-28 pb-16
                        grid grid-cols-1 lg:grid-cols-2 gap-12 xl:gap-20 items-center relative z-10">

          {/* ── LEFT: copy ── */}
          <div className="max-w-xl">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
              <div className="label-tag mb-7 inline-flex items-center gap-1.5"><Leaf size={13} weight="duotone" /> Temperos & Produtos Naturais da Amazônia</div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 44 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1 }}
              className="font-display mb-6"
              style={{ fontSize: 'clamp(2.8rem,5vw,5.2rem)', lineHeight: 1.05, color: 'var(--heading)', fontWeight: 700 }}
            >
              Mais sabor e<br />saúde nas<br />
              <em style={{ fontStyle: 'italic', color: 'var(--heading-em)' }}>suas receitas</em>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.22 }}
              className="leading-relaxed mb-9" style={{ color: 'var(--text-mid)', maxWidth: 420, fontSize: '1.15rem' }}
            >
              Temperos naturais, ervas e produtos da Amazônia para transformar qualquer prato em uma verdadeira experiência de sabor. Entrega rápida na sua porta!
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.32 }}
              className="flex flex-wrap gap-3 mb-10"
            >
              <Link to="/produtos" className="btn-primary">Explorar a loja →</Link>
              <Link to="/sobre" className="btn-outline">Nossa história</Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.48 }}
              className="flex items-center gap-4 pt-6"
              style={{ borderTop: '1px solid rgba(168,216,174,0.45)' }}
            >
              <div className="flex">
                {['#166534','#15803d','#16a34a','#22c55e'].map((color, i) => (
                  <span key={i} className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ background: color, border: '2px solid var(--surface)', marginLeft: i === 0 ? 0 : -8 }}>
                    <UserCircle size={22} weight="fill" color="rgba(255,255,255,0.9)" />
                  </span>
                ))}
              </div>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--heading)' }}>2 lojas físicas</p>
                <p className="text-xs" style={{ color: 'var(--text-light)' }}>Parnaíba – PI e Fortaleza – CE</p>
              </div>
            </motion.div>
          </div>

          {/* ── RIGHT: fileira vertical de produtos ── */}
          <div className="hidden lg:flex flex-col gap-3.5 w-full">

            {/* header da coluna */}
            <motion.div
              initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.3 }}
              className="flex items-center justify-between mb-1"
            >
              <p className="text-xs font-medium tracking-widest uppercase" style={{ color: 'var(--nat-bright)' }}>
                ✦ Produtos recentes
              </p>
              <Link to="/produtos" className="text-xs transition-colors"
                style={{ color: 'var(--text-light)', textDecoration: 'none' }}
                onMouseEnter={e => e.currentTarget.style.color = 'var(--nat-bright)'}
                onMouseLeave={e => e.currentTarget.style.color = 'var(--text-light)'}
              >
                Ver todos →
              </Link>
            </motion.div>

            {sortedProducts.length === 0
              /* skeleton */
              ? [0,1,2,3].map(i => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-2xl"
                    style={{ background: 'var(--surface-card-recent)', border: '1px solid var(--border)' }}>
                    <div className="skeleton rounded-xl flex-shrink-0" style={{ width: 76, height: 76 }} />
                    <div className="flex-1 space-y-2">
                      <div className="skeleton h-3 rounded w-1/2" />
                      <div className="skeleton h-4 rounded w-3/4" />
                      <div className="skeleton h-3 rounded w-1/3" />
                    </div>
                  </div>
                ))
              /* real cards */
              : sortedProducts.slice(0, 5).map((p, i) => {
                  const price = parseFloat(p.active_price || p.price)
                  return (
                    <motion.div
                      key={p.id}
                      initial={{ opacity: 0, x: 28 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.45, delay: 0.38 + i * 0.07 }}
                    >
                      <Link to={`/produto/${p.slug}`}
                        className="flex items-center gap-4 p-4 rounded-2xl group transition-all duration-250"
                        style={{
                          textDecoration: 'none',
                          background: 'var(--surface-card-recent)',
                          border: '1px solid var(--border)',
                          boxShadow: '0 4px 18px rgba(26,60,31,0.13), 0 1px 4px rgba(26,60,31,0.07)',
                        }}
                        onMouseEnter={e => {
                          e.currentTarget.style.transform = 'translateX(4px)'
                          e.currentTarget.style.boxShadow = '0 12px 36px rgba(26,60,31,0.22)'
                          e.currentTarget.style.borderColor = 'var(--nat-light)'
                        }}
                        onMouseLeave={e => {
                          e.currentTarget.style.transform = 'translateX(0)'
                          e.currentTarget.style.boxShadow = '0 4px 18px rgba(26,60,31,0.13), 0 1px 4px rgba(26,60,31,0.07)'
                          e.currentTarget.style.borderColor = 'var(--border)'
                        }}
                      >
                        {/* thumbnail */}
                        <div className="relative flex-shrink-0 rounded-xl overflow-hidden"
                          style={{ width: 76, height: 76, background: PICK_GRADIENTS[i % PICK_GRADIENTS.length] }}>
                          {p.image
                            ? <img src={imageUrl(p.image)} alt={p.name}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                onError={e => { e.target.style.display = 'none' }} />
                            : <div className="w-full h-full flex items-center justify-center" style={{ color: 'var(--nat-mid)' }}><Leaf size={28} weight="duotone" /></div>
                          }
                          {/* index badge — order indicator */}
                          <span className="absolute bottom-1 right-1 w-4 h-4 rounded-full flex items-center justify-center text-[8px] font-bold text-white"
                            style={{ background: 'rgba(26,60,31,0.72)' }}>
                            {i + 1}
                          </span>
                        </div>

                        {/* info */}
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] tracking-wider uppercase mb-0.5 truncate"
                            style={{ color: 'var(--text-light)' }}>
                            {p.category_name || 'Natural'}
                          </p>
                          <p className="font-display text-base leading-snug line-clamp-1 mb-1.5"
                            style={{ color: 'var(--heading)' }}>
                            {p.name}
                          </p>
                          <div className="flex items-center gap-2">
                            <span className="font-display text-base font-bold" style={{ color: 'var(--heading)' }}>
                              R$ {price.toFixed(2).replace('.', ',')}
                            </span>
                            {(p.is_featured || p.is_bestseller) && (
                              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded-full"
                                style={{ background: 'var(--nat-pale)', color: 'var(--nat-bright)' }}>
                                {p.is_bestseller ? '+ vendido' : '★'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* arrow */}
                        <span className="text-sm opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 -mr-1"
                          style={{ color: 'var(--nat-bright)' }}>›</span>
                      </Link>
                    </motion.div>
                  )
                })
            }

            {/* "ver mais" se tiver mais de 5 */}
            {sortedProducts.length > 5 && (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.75 }}
              >
                <Link to="/produtos"
                  className="flex items-center justify-center gap-2 py-3 rounded-2xl text-sm font-medium transition-all duration-200"
                  style={{
                    textDecoration: 'none',
                    border: '1.5px dashed var(--nat-light)',
                    color: 'var(--text-mid)',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.borderColor = 'var(--nat-bright)'
                    e.currentTarget.style.color = 'var(--nat-bright)'
                    e.currentTarget.style.background = 'var(--nat-pale)'
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.borderColor = 'var(--nat-light)'
                    e.currentTarget.style.color = 'var(--text-mid)'
                    e.currentTarget.style.background = 'transparent'
                  }}
                >
                  + {sortedProducts.length - 5} produtos na loja
                </Link>
              </motion.div>
            )}
          </div>

        </div>
      </section>

      {/* ══ MARQUEE ══ */}
      <Marquee />

      {/* ══ CATEGORIES ══ */}
      <section className="pt-20 pb-10 px-6 sm:px-12 lg:px-20 relative z-10">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'var(--surface-2)' }} />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="section-label">Navegue por categoria</div>
              <h2 className="section-title">O que você <em>busca hoje?</em></h2>
            </div>
            <Link to="/produtos" className="btn-outline self-start sm:self-auto">Ver todas →</Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {cats.map((c, i) => {
              const isLastOdd = cats.length % 2 !== 0 && i === cats.length - 1
              return (
                <FadeUp key={i} delay={i * 0.07}
                  className={isLastOdd ? 'col-span-2 sm:col-span-1' : ''}>
                  <Link to={c.id ? `/produtos?category=${c.id}` : '/produtos'}
                    style={{ textDecoration: 'none' }} className="block h-full">
                    <CatCard {...c} />
                  </Link>
                </FadeUp>
              )
            })}
          </div>
        </div>
      </section>

      {/* ══ PICKS — horizontal scroll ══ */}
      <section className="pt-10 pb-20 relative z-10" style={{ background: 'var(--surface-2)' }}>
        <div className="max-w-7xl mx-auto">
          <div className="flex items-end justify-between mb-10 px-6 sm:px-12 lg:px-20">
            <div>
              <div className="section-label">Seleção de hoje</div>
              <h2 className="section-title">Escolhas <em>certeiras</em> para você</h2>
            </div>
            <Link to="/produtos" className="btn-outline hidden sm:flex">Ver todos →</Link>
          </div>

          {sortedProducts.length === 0 ? (
            /* Skeleton while loading */
            <div className="flex gap-5 overflow-hidden px-6 sm:px-12 lg:px-20">
              {[0,1,2,3,4].map(i => (
                <div key={i} className="flex-shrink-0 rounded-2xl overflow-hidden" style={{ width: 220, border: '1px solid var(--border)', background: 'var(--surface-card)' }}>
                  <div className="skeleton" style={{ height: 160 }} />
                  <div className="p-4 space-y-2">
                    <div className="skeleton h-3 rounded w-1/2" />
                    <div className="skeleton h-4 rounded w-3/4" />
                    <div className="skeleton h-3 rounded w-2/3" />
                    <div className="skeleton h-8 rounded mt-3" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              className="flex gap-3 sm:gap-5 overflow-x-auto scrollbar-hide pb-4 pl-4 pr-4 sm:px-12 lg:px-20 scroll-pl-4 sm:scroll-pl-0"
              style={{ scrollSnapType: 'x mandatory' }}
            >
              {sortedProducts.map((p, i) => (
                <div key={p.id} style={{ scrollSnapAlign: 'start' }}>
                  <PickCard product={p} index={i} />
                </div>
              ))}
              {/* "Ver todos" sentinel card */}
              <div className="flex-shrink-0 flex items-center justify-center rounded-2xl"
                style={{ width: 160, background: 'var(--nat-pale)', border: '1px solid var(--border)', minHeight: 280 }}>
                <Link to="/produtos" style={{ textDecoration: 'none' }}
                  className="flex flex-col items-center gap-3 p-6 text-center">
                  <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl"
                    style={{ background: 'var(--nat-forest)', color: '#fff' }}>→</div>
                  <p className="font-display text-sm leading-snug" style={{ color: 'var(--heading)' }}>
                    Ver todos os produtos
                  </p>
                </Link>
              </div>
            </div>
          )}

          <div className="text-center mt-6 sm:hidden px-6">
            <Link to="/produtos" className="btn-outline">Ver todos os produtos</Link>
          </div>
        </div>
      </section>

      {/* ══ FEATURE BANNER ══ */}
      <div className="px-6 sm:px-12 lg:px-20 py-12 relative z-10" style={{ background: 'var(--surface)' }}>
        <div className="max-w-7xl mx-auto rounded-3xl p-10 lg:p-16 grid lg:grid-cols-2 gap-12 items-center relative overflow-hidden"
          style={{ background: 'var(--nat-forest)' }}>
          <div className="absolute inset-0 pointer-events-none" style={{
            background: 'radial-gradient(circle at 85% 20%, rgba(74,158,86,0.22) 0%, transparent 50%), radial-gradient(circle at 15% 90%, rgba(125,191,106,0.1) 0%, transparent 45%)'
          }} />
          <FadeUp>
            <div className="relative z-10">
              <p className="text-xs tracking-widest uppercase mb-4" style={{ color: 'var(--nat-accent)' }}>✦ &nbsp; Por que Raízes e Ervas</p>
              <h2 className="font-display text-3xl lg:text-4xl text-white mb-4" style={{ lineHeight: 1.15 }}>
                O melhor delivery<br /><em style={{ fontStyle: 'italic', color: 'var(--nat-accent)' }}>da região</em>
              </h2>
              <p className="text-sm leading-relaxed mb-8" style={{ color: 'rgba(255,255,255,0.75)' }}>
                Experimente nossos produtos sem sair do conforto da sua casa. Temos opções incríveis de temperos e produtos naturais entregues rapidamente onde você estiver.
              </p>
              <div className="flex gap-8">
                {[['2','Lojas'],['🚚','Delivery'],['📲','WhatsApp']].map(([n, l]) => (
                  <div key={l}>
                    <span className="font-display text-3xl text-white block leading-none mb-1">{n}</span>
                    <span className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>{l}</span>
                  </div>
                ))}
              </div>
            </div>
          </FadeUp>
          <div className="relative z-10 flex flex-col gap-4">
            {[
              { icon: <Leaf size={26} weight="duotone" />, title: 'Variedade de temperos naturais', desc: 'Chimichurri, Limão Pepper, Tempero do Chef, Pápricas, Alho Frito, Cominho e muito mais para transformar seu prato.' },
              { icon: <MapPin size={26} weight="duotone" />, title: 'Parnaíba – PI', desc: 'Rua Osvaldo Cruz, Nº 1469 – Boa Esperança. Atendimento presencial e delivery. (86) 99469-7376' },
              { icon: <MapPin size={26} weight="duotone" />, title: 'Fortaleza – CE', desc: 'Rua Amazonas, Nº 1590 – Panamericano. Venha nos visitar ou peça pelo WhatsApp. (85) 99452-1213' },
            ].map((item, i) => (
              <FadeUp key={i} delay={i * 0.1}>
                <div className="flex items-start gap-4 p-5 rounded-xl transition-all duration-300 cursor-default"
                  style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.1)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.12)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
                >
                  <span className="flex-shrink-0 mt-0.5" style={{ color: 'rgba(168,216,174,0.85)' }}>{item.icon}</span>
                  <div>
                    <p className="text-sm font-semibold text-white mb-1" style={{ fontFamily: 'DM Sans' }}>{item.title}</p>
                    <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.68)' }}>{item.desc}</p>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </div>

      {/* ══ RITUAL STEPS ══ */}
      <section className="py-20 px-6 sm:px-12 lg:px-20 relative z-10 overflow-hidden"
        style={{ background: 'var(--nat-forest)' }}>
        <div className="absolute inset-0 pointer-events-none" style={{
          background: 'radial-gradient(circle at 90% 50%, rgba(74,158,86,0.18) 0%, transparent 55%), radial-gradient(circle at 5% 30%, rgba(125,191,106,0.09) 0%, transparent 40%)'
        }} />
        <div className="max-w-7xl mx-auto relative z-10">
          <h2 className="font-display text-3xl lg:text-4xl text-white mb-12 max-w-xs" style={{ lineHeight: 1.15 }}>
            Peça agora <em style={{ fontStyle: 'italic', color: 'var(--nat-accent)' }}>em 4 passos simples</em>
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <StepBlock num="01" title="Explore a loja" desc="Navegue pelos produtos, veja temperos, ervas e especiarias. Encontre tudo o que precisa para temperar suas receitas." delay={0} />
            <StepBlock num="02" title="Adicione à cesta" desc="Escolha seus produtos favoritos e adicione ao carrinho. Chimichurri, Limão Pepper, Pápricas e muito mais." delay={0.1} />
            <StepBlock num="03" title="Finalize o pedido" desc="Escolha retirar na loja (Parnaíba ou Fortaleza) ou receber em casa via delivery rápido." delay={0.2} />
            <StepBlock num="04" title="Receba e aproveite!" desc="Seus temperos naturais chegam frescos e prontos para transformar qualquer prato em algo especial." delay={0.3} />
          </div>
        </div>
      </section>

      {/* ══ REVIEWS ══ */}
      <section className="py-20 px-6 sm:px-12 lg:px-20 relative z-10">
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'var(--surface-2)' }} />
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="mb-10">
            <div className="section-label">Quem já transformou</div>
            <h2 className="section-title">Histórias <em>reais</em></h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {REVIEWS.map((r, i) => (
              <FadeUp key={i} delay={i * 0.08}>
                <div className="card p-5 hover:-translate-y-1">
                  <div className="text-sm mb-3" style={{ color: 'var(--nat-accent)', letterSpacing: 2 }}>{'★'.repeat(r.stars)}</div>
                  <p className="font-display text-sm italic mb-5 leading-relaxed" style={{ color: 'var(--text)' }}>{r.text}</p>
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0" style={{ background: r.color }}>{r.initials}</div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--heading)' }}>{r.name}</p>
                      <p className="text-xs" style={{ color: 'var(--text-light)' }}>{r.loc}</p>
                    </div>
                  </div>
                </div>
              </FadeUp>
            ))}
          </div>
        </div>
      </section>

      {/* ══ SUBSCRIBE ══ */}
      <div className="px-6 sm:px-12 lg:px-20 py-10 relative z-10" style={{ background: 'var(--surface)' }}>
        <div className="max-w-7xl mx-auto rounded-2xl p-8 lg:p-12 flex flex-col sm:flex-row justify-between items-center gap-6"
          style={{ background: 'var(--nat-pale)', border: '1px solid rgba(74,158,86,0.15)' }}>
          <div>
            <h3 className="font-display text-2xl mb-1" style={{ color: 'var(--heading)' }}>Peça pelo WhatsApp agora! 📲</h3>
            <p className="text-sm" style={{ color: 'var(--text-mid)' }}>
              Entrega rápida para Parnaíba–PI e Fortaleza–CE. Fale com a gente e receba no conforto da sua casa.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
            <a href="https://wa.me/5586994697376" target="_blank" rel="noopener noreferrer"
              className="btn-primary whitespace-nowrap text-center">
              📲 Parnaíba – (86) 99469-7376
            </a>
            <a href="https://wa.me/5585994521213" target="_blank" rel="noopener noreferrer"
              className="btn-outline whitespace-nowrap text-center">
              📲 Fortaleza – (85) 99452-1213
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
