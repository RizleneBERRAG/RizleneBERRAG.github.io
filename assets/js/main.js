// Portfolio Rizlene Berrag : animations du haut de page, apparitions, chiffres, bandeau, curseur.
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  window.addEventListener('pointermove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });

  // Le haut de page apparaît au chargement
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('is-loaded')));

  // ---------- Barre de navigation et progression ----------
  const nav = document.querySelector('.nav');
  const bar = document.querySelector('.progress span');
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (bar) bar.style.setProperty('--s', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
    if (nav) nav.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // ---------- Chiffres qui défilent ----------
  const fmt = (v, dec) => v.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }).replace(/ /g, ' ');
  const count = (el) => {
    const end = parseFloat(el.dataset.count);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    if (reduce) { el.textContent = fmt(end, dec); return; }
    const dur = end > 1000 ? 2200 : 1500;
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt(end * e, dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // ---------- Apparitions au défilement ----------
  const targets = document.querySelectorAll('.reveal, [data-viz], [data-count]');
  const onShow = (el) => {
    el.classList.add('is-in');
    if (el.hasAttribute('data-count')) count(el);
    if (el.hasAttribute('data-rag')) startRag(el);
  };
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { onShow(e.target); io.unobserve(e.target); }
    }, { threshold: 0.2, rootMargin: '0px 0px -6% 0px' });
    targets.forEach((el) => io.observe(el));
  } else {
    root.classList.add('no-io');
    targets.forEach(onShow);
  }

  // ---------- RAG : la question s'écrit, puis les étapes s'allument ----------
  function startRag(fig) {
    const text = fig.querySelector('[data-type]');
    const steps = [...fig.querySelectorAll('.steps li')];
    let i = 0;
    const cycle = () => {
      steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
      i = (i + 1) % steps.length;
    };
    const run = () => { cycle(); setInterval(cycle, 1700); };
    if (!text || reduce) { run(); return; }
    const full = text.textContent;
    text.textContent = '';
    text.classList.add('is-typing');
    let n = 0;
    const type = () => {
      n += 1;
      text.textContent = full.slice(0, n);
      if (n < full.length) setTimeout(type, 28 + Math.random() * 40);
      else { setTimeout(() => text.classList.remove('is-typing'), 900); setTimeout(run, 400); }
    };
    setTimeout(type, 300);
  }

  // ---------- Haut de page : les sites flottent et suivent la souris ----------
  const floats = [...document.querySelectorAll('[data-floats] .fl')].map((el) => ({ el, depth: parseFloat(el.dataset.depth) || 0.5, x: 0, y: 0 }));

  // ---------- Bandeau qui glisse ----------
  const tickRow = document.querySelector('.ticker__row');
  const ticker = document.querySelector('.ticker');
  let tickW = 0;
  let tickVisible = true;
  const measureTick = () => { if (tickRow) tickW = tickRow.scrollWidth / 2; };
  measureTick();
  window.addEventListener('resize', measureTick);
  if (document.fonts) document.fonts.ready.then(measureTick);
  if (ticker && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { tickVisible = e.isIntersecting; }).observe(ticker);

  // ---------- Téléphones en léger décalage au défilement ----------
  const phones = [...document.querySelectorAll('.phone')];

  // ---------- Curseur « Voir le site » ----------
  const cursor = document.querySelector('.cursor');
  const cur = { x: -200, y: -200, s: 0, ts: 0 };
  if (cursor && fine && !reduce) {
    root.classList.add('has-cursor');
    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('pointerenter', () => { cursor.firstElementChild.textContent = el.dataset.cursor; cur.ts = 1; });
      el.addEventListener('pointerleave', () => { cur.ts = 0; });
    });
  }

  // ---------- Écrans tactiles : la capture défile avec la page ----------
  const touch = window.matchMedia('(hover: none)').matches && !reduce;
  if (touch) root.classList.add('touch');
  const shots = [...document.querySelectorAll('.frame, .w3__item')];

  // ---------- Réalisations : le mur, les colonnes glissent à des vitesses différentes ----------
  const w3Cols = document.querySelector('.w3__cols');
  const w3ColEls = [...document.querySelectorAll('.w3__col')].map((el) => ({ el, speed: parseFloat(el.dataset.speed) || 0 }));
  const w3Wide = window.matchMedia('(min-width: 981px)');


  // ---------- Une seule boucle d'animation ----------
  let drift = 0;
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(64, now - last);
    last = now;
    const vh = window.innerHeight;

    if (tickRow && tickVisible && tickW) {
      drift += dt * 0.03;
      const x = (window.scrollY * 0.4 + drift) % tickW;
      tickRow.style.transform = `translate3d(${(-x).toFixed(1)}px,0,0)`;
    }

    if (floats.length && fine && window.scrollY < vh * 1.2) {
      const cx = (mouse.x / window.innerWidth - 0.5) * 2;
      const cy = (mouse.y / vh - 0.5) * 2;
      for (const f of floats) {
        f.x += (cx * 36 * f.depth - f.x) * 0.06;
        f.y += (cy * 26 * f.depth - f.y) * 0.06;
        f.el.style.setProperty('--mx', `${f.x.toFixed(2)}px`);
        f.el.style.setProperty('--my', `${f.y.toFixed(2)}px`);
      }
    }

    for (const p of phones) {
      const r = p.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > vh + 200) continue;
      const k = (r.top + r.height / 2 - vh / 2) / vh;
      p.style.setProperty('--py', `${(k * -60).toFixed(1)}px`);
    }

    if (touch) {
      for (const s of shots) {
        const r = s.getBoundingClientRect();
        const pr = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        s.style.setProperty('--p', pr.toFixed(3));
      }
    }

    if (w3Cols && w3Wide.matches) {
      const r = w3Cols.getBoundingClientRect();
      if (r.bottom > -200 && r.top < vh + 200) {
        const k = (r.top + r.height / 2 - vh / 2) / vh;
        for (const c of w3ColEls) c.el.style.setProperty('--wy', `${(k * c.speed * 600).toFixed(1)}px`);
      }
    }

    if (cursor && root.classList.contains('has-cursor')) {
      cur.x += (mouse.x - cur.x) * 0.22;
      cur.y += (mouse.y - cur.y) * 0.22;
      cur.s += (cur.ts - cur.s) * 0.18;
      cursor.style.setProperty('--cx', `${cur.x.toFixed(1)}px`);
      cursor.style.setProperty('--cy', `${cur.y.toFixed(1)}px`);
      cursor.style.setProperty('--cs', cur.s.toFixed(3));
    }

    requestAnimationFrame(frame);
  };
  if (!reduce) requestAnimationFrame(frame);

  // ---------- Visionneuse : la page d'accueil d'un projet en entier ----------
  const viewer = document.querySelector('.viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    const vName = viewer.querySelector('[data-v-name]');
    const vMeta = viewer.querySelector('[data-v-meta]');
    const vUrl = viewer.querySelector('[data-v-url]');
    const vPage = viewer.querySelector('[data-v-page]');
    const vMobile = viewer.querySelector('[data-v-mobile]');
    const vDesk = viewer.querySelector('.viewer__desk');
    let opener = null;
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const d = btn.dataset;
        opener = btn;
        vName.textContent = d.name;
        vMeta.textContent = d.meta;
        vPage.src = d.page;
        vPage.alt = `Page d'accueil du site ${d.name} sur ordinateur`;
        vMobile.src = d.mobile;
        vMobile.alt = `Page d'accueil du site ${d.name} sur téléphone`;
        vUrl.hidden = !d.url;
        if (d.url) vUrl.href = d.url;
        vDesk.scrollTop = 0;
        vDesk.parentElement.scrollTop = 0;
        cur.ts = 0;
        viewer.showModal();
        vDesk.focus({ preventScroll: true });
      });
    });
    viewer.querySelector('[data-v-close]').addEventListener('click', () => viewer.close());
    viewer.addEventListener('click', (e) => { if (e.target === viewer) viewer.close(); });
    viewer.addEventListener('close', () => { if (opener) opener.focus({ preventScroll: true }); });
  }

  // ---------- Bouton « Copier l'adresse » ----------
  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copy;
      try {
        await navigator.clipboard.writeText(value);
        const old = btn.textContent;
        btn.textContent = 'Adresse copiée';
        setTimeout(() => { btn.textContent = old; }, 2000);
      } catch (err) {
        window.location.href = `mailto:${value}`;
      }
    });
  });
})();
