import { Link } from 'react-router-dom'
import { Instagram, Facebook, MapPin, Leaf } from 'lucide-react'
import { WhatsappLogo, Phone } from '@phosphor-icons/react'

export default function Footer() {
  return (
    <footer style={{ background: 'var(--nat-forest)' }} className="pt-12 sm:pt-16 pb-6 relative z-10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8">

        {/* ── Grid principal ── */}
        <div
          className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 pb-8 sm:pb-10"
          style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
        >
          {/* Brand — largura total no mobile */}
          <div className="col-span-2 lg:col-span-1">
            <div className="flex items-center gap-3 mb-4">
              <img src="/logo.png" alt="Raízes e Ervas da Amazônia"
                className="h-12 w-12 sm:h-14 sm:w-14 object-contain drop-shadow-lg bg-white/95 rounded-full p-1" />
              <div>
                <div className="font-display text-lg sm:text-xl italic text-white leading-tight">
                  Raízes <span style={{ color: 'var(--nat-accent)' }}>&</span> Ervas
                </div>
                <div className="text-[10px] tracking-[0.2em] uppercase" style={{ color: 'rgba(168,216,174,0.6)' }}>
                  da Amazônia
                </div>
              </div>
            </div>
            <p className="text-sm leading-relaxed mb-5 max-w-xs sm:max-w-56" style={{ color: 'rgba(255,255,255,0.72)' }}>
              Conexão entre a sabedoria ancestral das plantas e a ciência moderna. Saúde que respeita a natureza e você.
            </p>
            <div className="flex gap-3">
              {[
                { icon: <Instagram size={16} />, href: '#', label: 'Instagram' },
                { icon: <Facebook size={16} />, href: '#', label: 'Facebook' },
                { icon: <WhatsappLogo size={16} weight="fill" />, href: 'https://wa.me/5586994697376', label: 'WhatsApp' },
              ].map((s) => (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label}
                  className="w-9 h-9 rounded-full flex items-center justify-center transition-all duration-200"
                  style={{ border: '1px solid rgba(168,216,174,0.25)', color: 'rgba(255,255,255,0.72)' }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--nat-accent)'; e.currentTarget.style.color = 'var(--nat-accent)' }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = 'rgba(168,216,174,0.25)'; e.currentTarget.style.color = 'rgba(255,255,255,0.72)' }}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Produtos */}
          <div>
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-4 sm:mb-5"
              style={{ color: 'var(--nat-accent)', fontFamily: 'DM Sans, sans-serif' }}>
              Produtos
            </h4>
            <ul className="space-y-2.5 list-none">
              {[['#', 'Chás & Ervas'], ['#', 'Óleos Essenciais'], ['#', 'Raízes e Cascas'], ['#', 'Suplementos'], ['#', 'Kits & Combos']].map(([href, label]) => (
                <li key={label}>
                  <a href={href} className="text-sm transition-colors duration-200"
                    style={{ color: 'rgba(255,255,255,0.72)', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.color = '#fff'}
                    onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.72)'}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Empresa */}
          <div>
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-4 sm:mb-5"
              style={{ color: 'var(--nat-accent)', fontFamily: 'DM Sans, sans-serif' }}>
              Empresa
            </h4>
            <ul className="space-y-2.5 list-none">
              {[['/sobre', 'Nossa História'], ['#', 'Sustentabilidade'], ['#', 'Certificações'], ['/contato', 'Contato']].map(([href, label]) => (
                <li key={label}>
                  <Link to={href} className="text-sm transition-colors duration-200"
                    style={{ color: 'rgba(255,255,255,0.72)', textDecoration: 'none' }}
                    onMouseEnter={e => e.currentTarget.style.color = '#fff'}
                    onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.72)'}>
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Nossas Lojas — largura total no mobile */}
          <div className="col-span-2 lg:col-span-1">
            <h4 className="text-xs font-semibold tracking-widest uppercase mb-4 sm:mb-5"
              style={{ color: 'var(--nat-accent)', fontFamily: 'DM Sans, sans-serif' }}>
              Nossas Lojas
            </h4>
            <ul className="grid grid-cols-2 lg:grid-cols-1 gap-4 list-none">
              {[
                { city: 'Parnaíba – PI', address: 'Rua Osvaldo Cruz, 1469', district: 'Boa Esperança', wa: 'https://wa.me/5586994697376', tel: '(86) 99469-7376' },
                { city: 'Fortaleza – CE', address: 'Rua Amazonas, 1590', district: 'Panamericano', wa: 'https://wa.me/5585994521213', tel: '(85) 99452-1213' },
              ].map((store) => (
                <li key={store.city} className="flex items-start gap-2.5 text-sm" style={{ color: 'rgba(255,255,255,0.72)' }}>
                  <MapPin size={14} style={{ color: 'var(--nat-accent)', flexShrink: 0, marginTop: 3 }} />
                  <div>
                    <p className="font-semibold text-white mb-0.5 text-xs sm:text-sm">{store.city}</p>
                    <p className="text-xs sm:text-sm">{store.address}</p>
                    <p className="text-xs sm:text-sm">{store.district}</p>
                    <a href={store.wa} target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 mt-1.5 text-xs font-medium hover:opacity-80 transition-opacity"
                      style={{ color: 'var(--nat-accent)' }}>
                      <WhatsappLogo size={13} weight="fill" /> {store.tel}
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* ── Rodapé inferior ── */}
        <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-4">
          <span className="text-xs order-2 sm:order-1" style={{ color: 'rgba(168,216,174,0.4)' }}>
            © 2026 Raízes e Ervas da Amazônia. Todos os direitos reservados.
          </span>
          <div className="flex items-center gap-5 order-1 sm:order-2">
            <Link to="/privacidade" className="text-xs transition-colors"
              style={{ color: 'rgba(168,216,174,0.55)', textDecoration: 'none' }}>Privacidade</Link>
            <Link to="/termos" className="text-xs transition-colors"
              style={{ color: 'rgba(168,216,174,0.55)', textDecoration: 'none' }}>Termos de Uso</Link>
          </div>
          <span className="text-xs flex items-center gap-1.5 order-3" style={{ color: 'rgba(168,216,174,0.4)' }}>
            Feito com <Leaf size={12} className="inline" style={{ color: 'rgba(168,216,174,0.6)' }} /> no Brasil
          </span>
        </div>

      </div>
    </footer>
  )
}
