/* global React, ReactDOM, useTweaks, TweaksPanel, TweakSection, TweakRadio, TweakColor, TweakSelect, TweakText, TweakToggle, TweakButton */

const { useState, useEffect, useRef, useMemo } = React;

const LOGO_SRC = "assets/logo-white.png";

// Deterministic-but-scattered dust positions for the shimmer mode.
const DUST_SPECS = (() => {
  const out = [];
  // simple seeded shuffle so the layout is stable across renders
  const seed = [7, 13, 21, 33, 47, 58, 64, 71, 79, 88, 4, 17, 26, 36, 51, 62, 73, 85, 92, 95];
  for (let i = 0; i < 22; i++) {
    const s = seed[i % seed.length];
    out.push({
      left:   `${(i * 47 + s * 3) % 100}%`,
      bottom: `${-10 + ((i * 31) % 30)}%`,
      delay:  `${(i * 0.7) % 9}s`,
      dur:    `${8 + ((i * 1.3) % 6)}s`,
      dx:     `${(i % 2 === 0 ? 1 : -1) * (10 + (i * 7) % 60)}px`,
      size:   `${2 + (i % 3)}px`,
    });
  }
  return out;
})();

const ANIMATIONS = [
  { id: 'shimmer',   label: 'Luxe Shimmer', hint: 'Brilho contínuo de ouro-rosé' },
  { id: 'veil',      label: 'Veil',         hint: 'Cortinas se abrindo' },
  { id: 'stamp',     label: 'Stamp',        hint: 'Entrada em carimbo' },
  { id: 'couture',   label: 'Couture',      hint: 'Fios + pétalas' },
  { id: 'editorial', label: 'Editorial',    hint: 'Revelação vertical + moldura' },
];

const PALETTES = [
  { id: 'blush', label: 'Blush',  swatch: ['#efc1d1','#2a1820','#f8f1ec'] },
  { id: 'rose',  label: 'Rosé',   swatch: ['#e8a9bf','#2a1620','#fbeeed'] },
  { id: 'mauve', label: 'Mauve',  swatch: ['#c6a4b1','#2a1820','#f5ece9'] },
  { id: 'cream', label: 'Cream',  swatch: ['#f4ecdf','#2c2018','#ffffff'] },
  { id: 'noir',  label: 'Noir',   swatch: ['#1d1418','#efc1d1','#f8f1ec'] },
];

const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "animation": "shimmer",
  "palette": ["#efc1d1", "#2a1820", "#f8f1ec"],
  "brandName": "Atelier ML",
  "tagline": "Peças atemporais, costuradas com intenção · Nova coleção Outono · Inverno MMXXVI",
  "ctaLabel": "Explorar Coleção",
  "showMarquee": true,
  "logoScale": 74
}/*EDITMODE-END*/;

// Map palette[0] hex → theme class, since CSS handles all color shifts via .theme-*.
const PALETTE_TO_THEME = {
  '#efc1d1': 'blush',
  '#e8a9bf': 'rose',
  '#c6a4b1': 'mauve',
  '#f4ecdf': 'cream',
  '#1d1418': 'noir',
};

/* ─── Static brand chrome ─── */

function Nav() {
  return (
    <nav className="nav" data-screen-label="01 Nav">
      <div className="nav-left">
        <a href="#">Novidades</a>
        <a href="#">Coleções</a>
        <a href="#">Editorial</a>
        <a href="#">Atelier</a>
      </div>
      <div className="nav-mark">M·L</div>
      <div className="nav-right">
        <a href="#"><span className="nav-bag-count">Buscar</span></a>
        <a href="#">Conta</a>
        <a href="#"><span className="nav-bag-count">Sacola <em>(0)</em></span></a>
      </div>
    </nav>
  );
}

function HeroMeta() {
  return (
    <React.Fragment>
      <div className="hero-meta tl">
        <div>MMXXVI</div>
        <div>Outono · Inverno</div>
      </div>
      <div className="hero-meta tr">
        <div>Look Book № 04</div>
        <div>São Paulo · Brasil</div>
      </div>
    </React.Fragment>
  );
}

function Marquee() {
  const items = [
    'Frete grátis acima de R$ 399',
    'Parcele em até 6× sem juros',
    'Troca facilitada em 30 dias',
    'Embalagem signature',
    'Edições limitadas',
    'Costurado no Brasil',
  ];
  // Duplicate items so the marquee loops seamlessly.
  const row = (
    <span>
      {items.map((t, i) => (
        <React.Fragment key={i}>
          <span>{t}</span>
          <span className="sep" aria-hidden="true"></span>
        </React.Fragment>
      ))}
    </span>
  );
  return (
    <div className="marquee" data-screen-label="03 Marquee">
      <div className="marquee-track">
        {row}{row}{row}
      </div>
    </div>
  );
}

/* ─── The hero mark with per-mode overlays ─── */

function HeroMark({ animation, scaleVw, replayKey }) {
  // Mask is data-url of the logo so the sheen sweep stays inside the mark shape.
  const style = {
    width: `min(${scaleVw}vw, 1100px)`,
    '--mark-mask': `url("${LOGO_SRC}")`,
  };

  return (
    <div
      key={replayKey}
      className={`hero-mark anim-${animation}`}
      style={style}
      data-screen-label="02 Mark"
    >
      <div className="mark-stack">
        {animation === 'veil' && (
          <React.Fragment>
            <div className="veil-l"></div>
            <div className="veil-r"></div>
          </React.Fragment>
        )}

        {animation === 'editorial' && (
          <div className="frame">
            <i className="ft"></i>
            <i className="fb"></i>
          </div>
        )}

        {animation === 'couture' && (
          <React.Fragment>
            <svg className="threads" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M -5 60 C 20 30, 35 70, 55 40 S 90 55, 110 30" />
              <path d="M -5 75 C 25 50, 40 90, 60 55 S 95 70, 110 50" />
              <path d="M -5 30 C 25 50, 50 20, 70 45 S 95 25, 110 50" />
              <path d="M -5 45 C 30 25, 55 65, 75 35 S 100 50, 110 25" />
            </svg>
            <div className="petals">
              <i style={{ left: '5%',  top: '-8%',  animationDelay: '0.2s', '--dx': '60px'  }}></i>
              <i style={{ left: '85%', top: '-12%', animationDelay: '1.4s', '--dx': '-40px' }}></i>
              <i style={{ left: '40%', top: '-6%',  animationDelay: '2.8s', '--dx': '20px'  }}></i>
              <i style={{ left: '70%', top: '-10%', animationDelay: '4.1s', '--dx': '-70px' }}></i>
              <i style={{ left: '20%', top: '-6%',  animationDelay: '5.3s', '--dx': '50px'  }}></i>
            </div>
          </React.Fragment>
        )}

        {animation === 'stamp' && <div className="pulse"></div>}

        {animation === 'shimmer' && (
          <React.Fragment>
            <div className="halo"></div>
            <div className="luxe-glow"></div>
          </React.Fragment>
        )}

        <img className="logo-mark" src={LOGO_SRC} alt="Atelier ML monogram" />

        {animation === 'shimmer' && (
          <React.Fragment>
            <div className="luxe-base"></div>
            <div className="luxe-sheen"></div>
            <div className="dust">
              {DUST_SPECS.map((s, i) => (
                <i key={i} style={{
                  left: s.left, bottom: s.bottom,
                  animationDelay: s.delay,
                  animationDuration: s.dur,
                  '--dx': s.dx,
                  width: s.size, height: s.size,
                }}></i>
              ))}
            </div>
          </React.Fragment>
        )}
      </div>
    </div>
  );
}

/* ─── Hero body (eyebrow, mark, brand name, CTA) ─── */

function Hero({ t, replayKey }) {
  return (
    <div className="hero">
      <HeroMeta />

      <div className="hero-eyebrow">
        <span className="line"></span>
        <span>Maison · Estabelecido MMXXV</span>
        <span className="line"></span>
      </div>

      <HeroMark
        animation={t.animation}
        scaleVw={t.logoScale}
        replayKey={replayKey}
      />

      <div className="hero-foot">
        <h1 className="hero-name">{t.brandName}</h1>
        <p className="hero-tagline">{t.tagline}</p>
        <button className="hero-cta" type="button">
          <span>{t.ctaLabel}</span>
          <span className="arrow">→</span>
        </button>
      </div>
    </div>
  );
}

/* ─── App + Tweaks ─── */

function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  const [replayKey, setReplayKey] = useState(0);

  // Re-trigger entry animations whenever animation mode changes.
  useEffect(() => { setReplayKey(k => k + 1); }, [t.animation]);

  const themeKey = PALETTE_TO_THEME[Array.isArray(t.palette) ? t.palette[0] : t.palette] || 'blush';
  const themeClass = `stage theme-${themeKey}`;

  const replay = () => setReplayKey(k => k + 1);

  return (
    <React.Fragment>
      <div className={themeClass}>
        <Nav />
        <div className="hairline-top"></div>
        <Hero t={t} replayKey={replayKey} />
        {t.showMarquee && <Marquee />}
      </div>

      <button className="replay" type="button" onClick={replay} aria-label="Replay animation">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
             strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12a9 9 0 1 0 3-6.7"></path>
          <path d="M3 4v5h5"></path>
        </svg>
        <span>Replay</span>
      </button>

      <TweaksPanel title="Tweaks">
        <TweakSection label="Animation" />
        <TweakSelect
          label="Reveal"
          value={t.animation}
          options={ANIMATIONS.map(a => ({ value: a.id, label: a.label }))}
          onChange={(v) => setTweak('animation', v)}
        />
        <div style={{
          fontSize: 10, color: 'rgba(41,38,27,.55)', marginTop: -4,
          lineHeight: 1.4, fontStyle: 'italic'
        }}>
          {ANIMATIONS.find(a => a.id === t.animation)?.hint}
        </div>

        <TweakSection label="Palette" />
        <TweakColor
          label="Theme"
          value={t.palette}
          options={PALETTES.map(p => p.swatch)}
          onChange={(v) => setTweak('palette', v)}
        />

        <TweakSection label="Logo" />
        <TweakSlider
          label="Scale"
          value={t.logoScale}
          min={40} max={92} step={2} unit="vw"
          onChange={(v) => setTweak('logoScale', v)}
        />

        <TweakSection label="Copy" />
        <TweakText
          label="Brand"
          value={t.brandName}
          onChange={(v) => setTweak('brandName', v)}
        />
        <TweakText
          label="Tagline"
          value={t.tagline}
          onChange={(v) => setTweak('tagline', v)}
        />
        <TweakText
          label="CTA"
          value={t.ctaLabel}
          onChange={(v) => setTweak('ctaLabel', v)}
        />

        <TweakSection label="Chrome" />
        <TweakToggle
          label="Bottom marquee"
          value={t.showMarquee}
          onChange={(v) => setTweak('showMarquee', v)}
        />

        <TweakButton onClick={replay}>Replay animation</TweakButton>
      </TweaksPanel>
    </React.Fragment>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
