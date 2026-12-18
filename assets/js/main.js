// Portfolio Rizlene Berrag : ouverture, apparitions, salle épinglée, visionneuse.
(() => {
  const doc = document;
  const root = doc.documentElement;
  const body = doc.body;
  const $ = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const wide = matchMedia('(min-width: 961px)');
  if (!reduce) root.classList.add('pin');

  // ---------- Titres découpés en lettres, sans couper les mots ----------
  const split = (el, delay) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((c) => {
        if (c.nodeType === 1 && c.tagName !== 'BR') { walk(c); return; }
        if (c.nodeType !== 3) return;
        const frag = doc.createDocumentFragment();
        c.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = doc.createElement('span');
          w.className = 'w';
          for (const ch of part) {
            const s = doc.createElement('span');
            s.className = /[-']/.test(ch) ? 'ch sg' : 'ch';
            s.textContent = ch;
            s.style.transitionDelay = `${delay(i).toFixed(3)}s`;
            i += 1;
            w.append(s);
          }
          frag.append(w);
        });
        c.replaceWith(frag);
      });
    };
    const label = el.textContent.trim();
    walk(el);
    if (/^H\d$/.test(el.tagName)) el.setAttribute('aria-label', label);
  };
  if (!reduce) {
    $$('[data-chars]').forEach((el) => split(el, (i) => 0.35 + i * 0.045));
    $$('[data-type]').forEach((el) => split(el, (i) => i * 0.022));
  }

  // ---------- Voile avec le nom, une fois par visite ----------
  let seen = false;
  try { seen = sessionStorage.getItem('rb-vu') === '1'; sessionStorage.setItem('rb-vu', '1'); } catch (e) { /* stockage indisponible */ }
  const ready = () => { body.classList.add('ready'); body.classList.remove('intro-on'); };
  if (reduce) ready();
  else if (!seen && !location.hash) { body.classList.add('intro-on'); setTimeout(ready, 1300); } else setTimeout(ready, 40);

  // ---------- Défilement doux ----------
  let lenis = null;
  if (window.Lenis && !reduce && fine) lenis = new window.Lenis({ lerp: 0.09 });
  const goTo = (target) => {
    const stage = target.id === 'haut' ? 0 : target;
    if (lenis) lenis.scrollTo(stage, { duration: 1.5 });
    else if (stage === 0) scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  };
  doc.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || a.hasAttribute('data-v-url') || a.classList.contains('skip')) return;
    const t = $(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    if (body.classList.contains('menu-open')) toggleMenu();
    history.replaceState(null, '', a.getAttribute('href') === '#haut' ? location.pathname : a.getAttribute('href'));
    goTo(t);
  });

  // ---------- Menu du téléphone ----------
  const mbtn = $('.menu-btn');
  const menu = $('.menu');
  function toggleMenu() {
    const open = body.classList.toggle('menu-open');
    mbtn.setAttribute('aria-expanded', String(open));
    $('span', mbtn).textContent = open ? 'Fermer' : 'Menu';
    root.style.overflow = open ? 'hidden' : '';
  }
  mbtn.addEventListener('click', toggleMenu);
  $$('a[download]', menu).forEach((a) => a.addEventListener('click', toggleMenu));
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && body.classList.contains('menu-open')) toggleMenu(); });

  // ---------- Chiffres ----------
  const fmt = (v) => Math.round(v).toLocaleString('fr-FR').replace(/\s/g, '\u00a0');
  const count = (el) => {
    const end = Number(el.dataset.count);
    const dur = end > 1000 ? 2200 : 1400;
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp((now - t0) / dur);
      el.textContent = fmt(end * (1 - (1 - k) ** 4));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // ---------- Apparitions ----------
  const watch = $$('.rv, .rv-clip, .tile');
  const show = (el) => {
    el.classList.add('in');
    if (el.hasAttribute('data-type')) el.classList.add('typed');
    if (!reduce) $$('[data-count]', el).forEach(count);
  };
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { show(e.target); io.unobserve(e.target); }
    }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    watch.forEach((el) => io.observe(el));
  } else watch.forEach(show);

  // ---------- Section en cours dans l'en-tête ----------
  if ('IntersectionObserver' in window) {
    const links = $$('.top nav a[href^="#"]');
    const spy = new IntersectionObserver((es) => es.forEach((e) => {
      const l = links.find((x) => x.getAttribute('href') === `#${e.target.id}`);
      if (l) e.isIntersecting ? l.setAttribute('aria-current', 'true') : l.removeAttribute('aria-current');
    }), { rootMargin: '-45% 0px -50% 0px' });
    links.forEach((l) => spy.observe($(l.getAttribute('href'))));
  }

  // ---------- Les quatre salles de l'ouverture ----------
  const slides = $$('.slide');
  const cap = $('[data-cap-out]');
  const num = $('[data-n]');
  const prog = $('.hero-prog i');
  const DUR = 6500;
  let k = 0;
  const run = () => {
    prog.style.transition = 'none';
    prog.style.transform = 'scaleX(0)';
    void prog.offsetWidth;
    prog.style.transition = `transform ${DUR}ms linear`;
    prog.style.transform = 'scaleX(1)';
  };
  if (!reduce) {
    run();
    setInterval(() => {
      if (doc.hidden || scrollY > innerHeight) return;
      slides[k].classList.remove('is-on');
      k = (k + 1) % slides.length;
      slides[k].classList.add('is-on');
      num.textContent = `0${k + 1}`;
      cap.style.opacity = 0;
      setTimeout(() => { cap.textContent = slides[k].dataset.cap; cap.style.opacity = 1; }, 480);
      run();
    }, DUR);
  }

  // ---------- Phrase qui s'allume mot à mot ----------
  const words = $('[data-words]');
  let qws = [];
  if (words && !reduce) {
    const label = words.textContent.trim();
    words.innerHTML = label.split(/ +|\n+/).filter(Boolean).map((w) => `<span class="qw" aria-hidden="true">${w}</span>`).join(' ');
    const sr = doc.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = label;
    words.prepend(sr);
    qws = $$('.qw', words);
  }

  // ---------- Une seule boucle : défilement, souris ----------
  const top = $('.top');
  const hero = $('.hero');
  const heroTitle = $('.hero-title');
  const slidesBox = $('.slides');
  const ring = $('.ring');
  const seq = $('.sequence');
  const items = $$('.seq-item');
  const figs = $$('.seq-shot');
  const seqN = $('.seq-count b');
  const seqP = $('.seq-prog i');
  const quote = $('.quote');
  const qbg = $('.q-bg');
  const duo = $('.duo-media');
  const block = $('.duo-block');
  const lines = $$('.timeline');
  const cursor = $('.cursor');
  const m = { x: innerWidth / 2, y: innerHeight / 2, cx: innerWidth / 2, cy: innerHeight / 2, hx: 0, hy: 0, fx: 0, fy: 0 };
  addEventListener('pointermove', (e) => { m.x = e.clientX; m.y = e.clientY; }, { passive: true });

  let lastY = scrollY;
  let cur = 0;
  let pf = null;
  const header = (y) => {
    top.classList.toggle('solid', y > 40);
    if (!body.classList.contains('menu-open')) {
      if (y > 500 && y > lastY + 3) top.classList.add('is-hidden');
      if (y < lastY - 3 || y < 200) top.classList.remove('is-hidden');
    }
    lastY = y;
  };
  top.addEventListener('focusin', () => top.classList.remove('is-hidden'));

  const onScroll = () => {
    const y = scrollY;
    const vh = innerHeight;
    if (y !== lastY || y === 0) header(y);
    if (reduce) return;
    if (y < vh) {
      const p = y / vh;
      heroTitle.style.transform = `translateY(${(-p * 60).toFixed(1)}px)`;
      heroTitle.style.opacity = clamp(1 - p * 1.6).toFixed(3);
      slidesBox.style.transform = `translateY(${(p * vh * 0.14).toFixed(1)}px)`;
    }
    if (ring) {
      const r = ring.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) ring.style.transform = `translateY(${(60 - clamp((vh - r.top) / (vh + r.height)) * 150).toFixed(1)}px)`;
    }
    if (wide.matches) {
      const r = seq.getBoundingClientRect();
      if (r.bottom > -50 && r.top < vh + 50) {
        const p = clamp(-r.top / (r.height - vh));
        const n = figs.length;
        const pos = p * n;
        figs.forEach((f, i) => {
          const e = clamp((pos - (i - 0.28)) / 0.56);
          const s = e < 0.5 ? 2 * e * e : 1 - ((-2 * e + 2) ** 2) / 2;
          if (i > 0) f.style.setProperty('--up', `${((1 - s) * 100).toFixed(2)}%`);
          f.style.setProperty('--z', (1.1 - clamp((pos - i + 0.4) / 1.4) * 0.1).toFixed(4));
        });
        const c = Math.min(n - 1, Math.floor(pos + 0.02));
        if (c !== cur) { items.forEach((it, i) => it.classList.toggle('is-on', i === c)); seqN.textContent = `0${c + 1}`; cur = c; }
        seqP.style.transform = `scaleX(${p.toFixed(4)})`;
      }
    }
    if (qws.length) {
      const r = quote.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) {
        const q = clamp((vh - r.top) / (vh + r.height));
        qbg.style.transform = `translateY(${((q - 0.5) * 9).toFixed(2)}%)`;
        const t = words.getBoundingClientRect();
        const lit = clamp((vh * 0.78 - t.top) / (vh * 0.85)) * (qws.length + 4);
        qws.forEach((w, i) => w.style.setProperty('--o', clamp(0.16 + (lit - i) * 0.28, 0.16, 1).toFixed(2)));
      }
    }
    if (duo) {
      const r = duo.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) block.style.setProperty('--dy', `${((0.5 - clamp((vh - r.top) / (vh + r.height))) * 70).toFixed(1)}px`);
    }
    lines.forEach((l) => {
      const r = l.getBoundingClientRect();
      if (r.bottom > -100 && r.top < vh) l.style.setProperty('--t', clamp((vh * 0.72 - r.top) / r.height).toFixed(3));
    });
  };

  const frame = (now) => {
    if (lenis) lenis.raf(now);
    onScroll();
    if (fine) {
      if (scrollY < innerHeight) {
        m.hx += ((m.x / innerWidth - 0.5) * -18 - m.hx) * 0.06;
        m.hy += ((m.y / innerHeight - 0.5) * -12 - m.hy) * 0.06;
        slidesBox.style.translate = `${m.hx.toFixed(1)}px ${m.hy.toFixed(1)}px`;
      }
      m.cx += (m.x - m.cx) * 0.22;
      m.cy += (m.y - m.cy) * 0.22;
      cursor.style.transform = `translate(${m.cx.toFixed(1)}px,${m.cy.toFixed(1)}px)`;
      if (pf) {
        m.fx += (m.x + 30 - m.fx) * 0.12;
        m.fy += (m.y - 110 - m.fy) * 0.12;
        pf.style.transform = `translate(${m.fx.toFixed(1)}px,${m.fy.toFixed(1)}px)`;
      }
    }
    requestAnimationFrame(frame);
  };
  if (reduce) { addEventListener('scroll', onScroll, { passive: true }); onScroll(); } else requestAnimationFrame(frame);

  // ---------- Souris : curseur à étiquette, photo des compétences ----------
  if (fine && !reduce) {
    const lab = $('span', cursor);
    doc.addEventListener('pointerover', (e) => {
      const t = e.target.closest('[data-cursor]');
      cursor.classList.toggle('on', !!t && !$('.viewer').open);
      if (t) lab.textContent = t.dataset.cursor;
    });
    pf = doc.createElement('div');
    pf.className = 'pr-float';
    pf.setAttribute('aria-hidden', 'true');
    pf.innerHTML = '<img alt="">';
    body.append(pf);
    $$('.pr[data-img]').forEach((p) => {
      p.addEventListener('pointerenter', () => { $('img', pf).src = p.dataset.img; pf.classList.add('on'); });
      p.addEventListener('pointerleave', () => pf.classList.remove('on'));
    });
  }

  // ---------- Visionneuse : un projet en entier ----------
  const viewer = $('.viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const v = (n) => $(`[data-v-${n}]`, viewer);
    const desk = $('.viewer-desk');
    let opener = null;
    $$('[data-view]').forEach((b) => b.addEventListener('click', () => {
      const d = b.dataset;
      opener = b;
      v('name').textContent = d.name;
      v('meta').textContent = d.meta;
      v('page').src = d.page;
      v('page').alt = `${d.name} sur ordinateur`;
      v('mobile').src = d.mobile;
      v('mobile').alt = `${d.name} sur téléphone`;
      v('url').hidden = !d.url;
      if (d.url) v('url').href = d.url;
      cursor.classList.remove('on');
      if (lenis) lenis.stop();
      viewer.showModal();
      desk.scrollTop = 0;
      desk.parentElement.scrollTop = 0;
      desk.focus({ preventScroll: true });
    }));
    v('close').addEventListener('click', () => viewer.close());
    viewer.addEventListener('close', () => { if (lenis) lenis.start(); if (opener) opener.focus({ preventScroll: true }); });
  }

  // ---------- Copier l'adresse, heure de Lyon ----------
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      const old = b.textContent;
      b.textContent = 'Adresse copiée';
      setTimeout(() => { b.textContent = old; }, 2000);
    } catch (err) { location.href = `mailto:${b.dataset.copy}`; }
  }));
  const clock = $('[data-clock]');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date()); };
  tick();
  setInterval(tick, 20000);
})();
