/* ═══════════════════════════════════════════════════════════════════════════
   MAVERICK GEAR — Premium Interactions v2.0
   Advanced scroll, cursor, parallax, and animation system
   ═══════════════════════════════════════════════════════════════════════════ */

(function(){
'use strict';

// ── DETECT TOUCH ──
const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
if(isTouch) document.body.style.cursor = 'auto';

// ── SCROLL PROGRESS BAR ──
let progBar = document.getElementById('scrollProgress');
if(!progBar){
  progBar = document.createElement('div');
  progBar.id = 'scrollProgress';
  document.body.prepend(progBar);
}

// ── SMOOTH SCROLL PROGRESS + NAVBAR ──
let ticking = false;
window.addEventListener('scroll', () => {
  if(!ticking){
    requestAnimationFrame(() => {
      const scrollH = document.documentElement.scrollHeight - innerHeight;
      const pct = scrollH > 0 ? (scrollY / scrollH * 100) : 0;
      progBar.style.width = pct + '%';

      const nav = document.getElementById('navbar');
      if(nav) nav.classList.toggle('scrolled', scrollY > 60);
      ticking = false;
    });
    ticking = true;
  }
}, {passive:true});

// ── ENHANCED CURSOR (desktop only) ──
if(!isTouch){
  const cursor = document.getElementById('cursor');
  const trail = document.getElementById('cursorTrail');
  if(cursor){
    let cx=0, cy=0, tx=0, ty=0;

    document.addEventListener('mousemove', e => {
      cx = e.clientX; cy = e.clientY;
      cursor.style.left = cx+'px';
      cursor.style.top = cy+'px';
    }, {passive:true});

    // Smooth trail
    if(trail){
      (function animTrail(){
        tx += (cx-tx)*.08;
        ty += (cy-ty)*.08;
        trail.style.left = tx+'px';
        trail.style.top = ty+'px';
        requestAnimationFrame(animTrail);
      })();
    }

    // Hover states
    document.addEventListener('mousedown', () => cursor.classList.add('clicking'));
    document.addEventListener('mouseup', () => cursor.classList.remove('clicking'));

    const hoverEls = 'a,button,.produto-card,.som-card,.style-tile,.social-icon,.nav-cart,.nav-settings,.chip,.gallery-thumb';
    document.querySelectorAll(hoverEls).forEach(el => {
      el.addEventListener('mouseenter', () => cursor.classList.add('hover-link'));
      el.addEventListener('mouseleave', () => cursor.classList.remove('hover-link'));
    });
  }
}

// ── HERO MOUSE PARALLAX ──
const hero = document.querySelector('.hero');
if(hero && !isTouch){
  hero.addEventListener('mousemove', e => {
    const rect = hero.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 100).toFixed(1);
    const y = ((e.clientY - rect.top) / rect.height * 100).toFixed(1);
    hero.style.setProperty('--mouse-x', x+'%');
    hero.style.setProperty('--mouse-y', y+'%');

    // Parallax layers
    const moto = hero.querySelector('.hero-moto');
    const grid = hero.querySelector('.hero-bg-grid');
    if(moto){
      const mx = (e.clientX/innerWidth - .5)*20;
      const my = (e.clientY/innerHeight - .5)*10;
      moto.style.transform = `translate(${mx}px,${my}px)`;
    }
    if(grid){
      const gx = (e.clientX/innerWidth - .5)*-8;
      const gy = (e.clientY/innerHeight - .5)*-4;
      grid.style.transform = `perspective(700px) rotateX(18deg) translate(${gx}px,${gy}px)`;
    }
  }, {passive:true});
}

// ── CARD SPOTLIGHT + 3D TILT ──
document.querySelectorAll('.produto-card').forEach(card => {
  card.addEventListener('mousemove', e => {
    const r = card.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width * 100).toFixed(1);
    const y = ((e.clientY - r.top) / r.height * 100).toFixed(1);
    card.style.setProperty('--card-mx', x+'%');
    card.style.setProperty('--card-my', y+'%');

    // 3D tilt
    const rx = ((e.clientY - r.top) / r.height - .5) * -8;
    const ry = ((e.clientX - r.left) / r.width - .5) * 8;
    card.style.transform = `translateY(-10px) scale(1.01) perspective(800px) rotateX(${rx}deg) rotateY(${ry}deg)`;
  }, {passive:true});

  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
    card.style.removeProperty('--card-mx');
    card.style.removeProperty('--card-my');
  });
});

// ── MAGNETIC BUTTONS ──
if(!isTouch){
  document.querySelectorAll('.btn-primary, .btn-ghost').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width/2);
      const dy = e.clientY - (r.top + r.height/2);
      btn.style.transform = `translate(${dx*.15}px,${dy*.2}px)`;
    }, {passive:true});
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// ── ENHANCED REVEAL (IntersectionObserver) ──
const revealObs = new IntersectionObserver((entries) => {
  entries.forEach((entry, i) => {
    if(entry.isIntersecting){
      // Stagger delay based on DOM position
      const siblings = Array.from(entry.target.parentElement?.children || []);
      const idx = siblings.indexOf(entry.target);
      entry.target.style.transitionDelay = (idx * 0.08) + 's';
      entry.target.classList.add('revealed');
      revealObs.unobserve(entry.target);
    }
  });
}, {threshold: 0.06, rootMargin: '0px 0px -50px 0px'});

document.querySelectorAll('.reveal-item').forEach(el => revealObs.observe(el));

// ── ANIMATED COUNTERS (enhanced) ──
const counterObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if(e.isIntersecting){
      animateCounter(e.target);
      counterObs.unobserve(e.target);
    }
  });
}, {threshold: 0.5});

document.querySelectorAll('.stat-number[data-target]').forEach(el => counterObs.observe(el));

function animateCounter(el){
  const target = +el.dataset.target;
  const duration = 2500;
  const start = performance.now();

  function update(now){
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    // Ease out quart
    const eased = 1 - Math.pow(1 - progress, 4);
    el.textContent = Math.floor(eased * target).toLocaleString('pt-BR');
    if(progress < 1) requestAnimationFrame(update);
    else el.textContent = target.toLocaleString('pt-BR');
  }
  requestAnimationFrame(update);
}

// ── HAMBURGER TOGGLE ANIMATION ──
const hamburger = document.getElementById('hamburger');
if(hamburger){
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    document.getElementById('navLinks')?.classList.toggle('open');
  });
  // Close on link click
  document.querySelectorAll('.nav-links a').forEach(a => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('open');
      document.getElementById('navLinks')?.classList.remove('open');
    });
  });
}

// ── SECTION PARALLAX ON SCROLL ──
if(!isTouch && window.innerWidth > 768){
  const parallaxEls = document.querySelectorAll('.section-header .section-title');
  window.addEventListener('scroll', () => {
    parallaxEls.forEach(el => {
      const rect = el.getBoundingClientRect();
      const speed = 0.05;
      const yPos = (rect.top - innerHeight/2) * speed;
      el.style.transform = `translateY(${yPos}px)`;
    });
  }, {passive:true});
}

// ── PAGE LOADED CLASS ──
window.addEventListener('load', () => {
  document.body.classList.add('page-loaded');
});

})();
