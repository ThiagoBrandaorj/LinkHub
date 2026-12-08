(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const hasGsap = typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = !/[?&]touch=1/.test(location.search) && matchMedia('(hover:hover) and (pointer:fine)').matches;
  const WA = '5521965970932';

  if (hasGsap) gsap.registerPlugin(ScrollTrigger);


  /* ---------- simbolo FD (utensilios) em SVG animavel ---------- */
  const FD_SVG = `<svg viewBox="0 0 200 200" aria-hidden="true">
<g class="u-plate"><path class="c1" fill="none" stroke="currentColor" stroke-width="9" d="M166.2 48.3A84 84 0 1 0 166.2 151.7"/><path class="c2" fill="none" stroke="currentColor" stroke-width="2" opacity=".7" d="M155.2 56.9A70 70 0 1 0 155.2 143.1"/></g>
<g class="u-sym" transform="translate(33 50) scale(.78)">
<g class="u-knife"><g fill="currentColor"><path d="M17.500 14H30.500Q32 14 32 16V46Q32 50 30 50H18Q16 50 16 46V16Q16 14 17.500 14Z"/><rect x="15.500" y="50" width="17" height="5" rx="1.500"/><path d="M16 55H32V88C32 100 28 108 16 116Z"/></g><g fill="var(--fdd)"><circle cx="24" cy="21" r="1.700"/><circle cx="24" cy="32" r="1.700"/><circle cx="24" cy="43" r="1.700"/></g><path d="M28 61V100" stroke="var(--fdd)" stroke-width="1" opacity=".6" fill="none"/></g>
<g class="u-spoon"><g transform="translate(32 24) rotate(-90) scale(.95 .62)"><path fill="currentColor" d="M-3.200 2Q-3.200 0 0 0T3.200 2L2.300 58Q2.200 63 6 65.500C10.500 68.500 10.500 86 0 86S-10.500 68.500-6 65.500Q-2.200 63-2.300 58Z"/><ellipse cx="0" cy="73" rx="5.200" ry="8.500" fill="none" stroke="var(--fdd)" stroke-width="1" opacity=".55"/></g></g>
<g class="u-fork"><g transform="translate(32 68) rotate(-90) scale(.9 .5)"><path fill="currentColor" d="M-3.300 2Q-3.300 0 0 0T3.300 2L2.400 40Q2.400 47 7.500 51C9.200 53 8.800 60 8.500 66L8.500 86Q8.500 87.500 7 87.500T5.500 86L5.500 70H3.600V88Q3.600 89.500 2.100 89.500T.6 88L.6 70H-.6V88Q-.6 89.500-2.100 89.500T-3.600 88V70H-5.500V86Q-5.500 87.500-7 87.500T-8.500 86L-8.500 66C-8.800 60-9.200 53-7.500 51Q-2.400 47-2.400 40Z"/></g></g>
<g class="u-pin"><g fill="currentColor"><rect x="102.500" y="12" width="7" height="16" rx="3.500"/><rect x="102.500" y="100" width="7" height="16" rx="3.500"/><rect x="97" y="26" width="18" height="76" rx="9"/></g><g class="u-ridges" stroke="var(--fdd)" stroke-width="1" opacity=".5" fill="none"><path d="M97.500 44H114.500M97.500 52H114.500M97.500 76H114.500M97.500 84H114.500"/></g></g>
<g class="u-pan"><path class="p1" fill="none" stroke="currentColor" stroke-width="5.500" d="M106 26A38 38 0 0 1 106 102"/><path class="p2" fill="none" stroke="currentColor" stroke-width="1.600" opacity=".7" d="M106 35A29 29 0 0 1 106 93"/></g></g></svg>`;
  $$('[data-fd]').forEach(el => el.innerHTML = FD_SVG);
  const fdParts = el => ({ knife: $('.u-knife', el), spoon: $('.u-spoon', el), fork: $('.u-fork', el), pin: $('.u-pin', el), p1: $('.p1', el), p2: $('.p2', el), c1: $('.c1', el), c2: $('.c2', el) });
  const fdPrep = p => { [p.c1, p.c2, p.p1, p.p2].forEach(path => { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L; }); };
  // monta o simbolo peca por peca: faca cai, colher e garfo entram, rolo desce, frigideira se desenha
  const fdBuild = (tl, p, at = 0) => {
    fdPrep(p);
    tl.to([p.c1, p.c2], { strokeDashoffset: 0, duration: 1.3, ease: 'power3.inOut', stagger: .12 }, at)
      .from(p.knife, { y: -90, opacity: 0, duration: 1, ease: 'expo.out' }, at + .5)
      .from(p.spoon, { x: -60, opacity: 0, duration: .9, ease: 'expo.out' }, at + .75)
      .from(p.fork, { x: -60, opacity: 0, duration: .9, ease: 'expo.out' }, at + .9)
      .from(p.pin, { y: -100, opacity: 0, duration: 1, ease: 'expo.out' }, at + .8)
      .to([p.p1, p.p2], { strokeDashoffset: 0, duration: 1.1, ease: 'power3.inOut', stagger: .15 }, at + 1.1)
      .add(() => [p.c1, p.c2, p.p1, p.p2].forEach(x => { x.style.strokeDasharray = 'none'; x.style.strokeDashoffset = 0; }));
    return tl;
  };
  // brincadeira ao passar o mouse: colher mexe, garfo balanca, rolo "rola"
  const fdWiggle = el => {
    const p = fdParts(el);
    gsap.timeline()
      .to(p.c1, { rotate: 8, svgOrigin: '100 100', duration: .5, yoyo: true, repeat: 1, ease: 'sine.inOut' }, 0)
      .to(p.spoon, { rotate: -14, svgOrigin: '58 68.7', duration: .25, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
      .to(p.fork, { rotate: 10, svgOrigin: '58 103', duration: .3, yoyo: true, repeat: 3, ease: 'sine.inOut' }, .05)
      .to(p.knife, { y: -4, duration: .2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0)
      .to(p.pin, { y: 3, duration: .2, yoyo: true, repeat: 3, ease: 'sine.inOut' }, 0);
  };

  /* ---------- smooth scroll ---------- */
  let lenis = null;
  if (typeof Lenis !== 'undefined' && !reduced && fine) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { offset: -60, duration: 1.4 });
    else (typeof target === 'string' ? $(target) : target)?.scrollIntoView({ behavior: 'smooth' });
  };
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length > 1 && $(id)) { e.preventDefault(); document.body.classList.remove('menu-open'); scrollTo(id); }
  }));

  /* ---------- loader ---------- */
  if (hasGsap) fdBuild(gsap.timeline({ delay: .15 }), fdParts($('.loader .fd')));
  const counter = $('.loader__n'), bar = $('.loader__bar i');
  let n = 0;
  const finishLoader = () => {
    document.body.classList.remove('is-loading');
    if (!hasGsap) { $('.loader').style.display = 'none'; return; }
    const tl = gsap.timeline();
    tl.to('.loader__inner', { y: -30, opacity: 0, duration: .5, ease: 'power3.in' })
      .to('.loader', { yPercent: -100, duration: 1, ease: 'expo.inOut' }, '-=.1')
      .add(intro, '-=.5')
      .set('.loader', { display: 'none' });
  };
  const tick = setInterval(() => {
    n = Math.min(100, n + Math.ceil(Math.random() * 9));
    counter.textContent = n;
    bar.style.width = n + '%';
    if (n >= 100) { clearInterval(tick); setTimeout(finishLoader, 250); }
  }, 70);

  /* ---------- intro do hero ---------- */
  function intro() {
    gsap.from('.hero .display', { y: 50, opacity: 0, duration: 1.3, ease: 'expo.out' });
    fdBuild(gsap.timeline({ delay: .5 }), fdParts($('.fd--nav')));
    gsap.from('.hero .eyebrow', { opacity: 0, y: 20, duration: 1, delay: .2 });
    gsap.from('.hero .reveal', { opacity: 0, y: 30, duration: 1.1, stagger: .15, delay: .5, ease: 'power3.out' });
    gsap.from('.arch', { clipPath: 'inset(100% 0 0 0 round 999px 999px 24px 24px)', duration: 1.6, ease: 'expo.out', delay: .2 });
    gsap.from('.arch img', { scale: 1.6, duration: 2, ease: 'expo.out', delay: .2 });
    gsap.from('.stamp, .chip', { scale: 0, opacity: 0, duration: 1, stagger: .15, delay: 1.1, ease: 'back.out(1.8)' });
  }

  /* ---------- scroll progress + nav ---------- */
  const prog = $('.progress i'), nav = $('.nav');
  let lastY = 0;
  const onScroll = () => {
    const y = scrollY, h = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    nav.classList.toggle('solid', y > 60);
    nav.classList.toggle('hide', y > lastY && y > 500 && !document.body.classList.contains('menu-open'));
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('.burger'), menuEl = $('.menu');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', open); menuEl.setAttribute('aria-hidden', !open); };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  $$('.menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));


  /* ---------- toque (iPhone, Android, iPad): a chama acompanha o dedo ---------- */
  if (!fine) {
    const c = $('.cursor'); if (c) c.style.display = 'none'; // no toque: so fagulhas, sem a chama
    const spark = (px, py, n = 1) => {
      if (reduced) return;
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i'); s.className = 'spark';
        s.style.left = (px + (Math.random() - .5) * 18) + 'px'; s.style.top = (py - 6 + (Math.random() - .5) * 10) + 'px';
        s.style.setProperty('--dx', (Math.random() - .5) * 44 + 'px'); s.style.setProperty('--dy', -(22 + Math.random() * 46) + 'px');
        s.style.setProperty('--sz', (2 + Math.random() * 3.5) + 'px');
        document.body.appendChild(s); setTimeout(() => s.remove(), 900);
      }
    };
    let lastSpark = 0;
    const follow = (e, burst) => {
      const t = e.touches[0]; if (!t) return;
      const now = performance.now();
      if (burst) spark(t.clientX, t.clientY, 6);
      else if (now - lastSpark > 60) { lastSpark = now; spark(t.clientX, t.clientY); }
    };
    const end = () => {};
    addEventListener('touchstart', e => follow(e, true), { passive: true });
    addEventListener('touchmove', e => follow(e, false), { passive: true });
    addEventListener('touchend', end, { passive: true });
    addEventListener('touchcancel', end, { passive: true });
  }

  /* ---------- cursor ---------- */
  if (fine) {
    const c = $('.cursor'), lab = $('.cursor__label');
    let x = 0, y = 0, cx = 0, cy = 0;
    let lastSpark = 0;
    addEventListener('mousemove', e => {
      x = e.clientX; y = e.clientY; c.classList.add('on');
      const now = performance.now();
      if (now - lastSpark > 45 && !reduced) {
        lastSpark = now;
        const s = document.createElement('i'); s.className = 'spark';
        s.style.left = (e.clientX + (Math.random() - .5) * 10) + 'px'; s.style.top = (e.clientY - 4) + 'px';
        s.style.setProperty('--dx', (Math.random() - .5) * 34 + 'px'); s.style.setProperty('--dy', -(18 + Math.random() * 40) + 'px');
        s.style.setProperty('--sz', (2 + Math.random() * 3.5) + 'px');
        document.body.appendChild(s); setTimeout(() => s.remove(), 900);
      }
    }, { passive: true });
    (function loop() { cx += (x - cx) * .2; cy += (y - cy) * .2; c.style.transform = `translate(${cx}px,${cy}px)`; requestAnimationFrame(loop); })();
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('[data-cursor]');
      if (t) { lab.textContent = t.dataset.cursor; c.classList.add('big'); }
      else c.classList.remove('big');
    });
  }

  /* ---------- botões magnéticos ---------- */
  if (fine && hasGsap) {
    $$('.magnetic').forEach(el => {
      const xTo = gsap.quickTo(el, 'x', { duration: .6, ease: 'power3' }), yTo = gsap.quickTo(el, 'y', { duration: .6, ease: 'power3' });
      el.addEventListener('mousemove', e => { const r = el.getBoundingClientRect(); xTo((e.clientX - r.left - r.width / 2) * .3); yTo((e.clientY - r.top - r.height / 2) * .35); });
      el.addEventListener('mouseleave', () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- tilt 3D ---------- */
  if (fine) {
    $$('[data-tilt]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
        el.style.transform = `perspective(900px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg)`;
      });
      el.addEventListener('mouseleave', () => el.style.transform = '');
    });
  }

  /* ---------- brasas (canvas) ---------- */
  $$('.embers').forEach(cv => {
    const ctx = cv.getContext('2d'); let W, H, ps = [];
    const size = () => { const r = cv.getBoundingClientRect(); W = cv.width = r.width; H = cv.height = r.height; };
    size(); addEventListener('resize', size);
    const mk = (init) => ({ x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: Math.random() * 2.2 + .4, vy: Math.random() * .7 + .25, vx: (Math.random() - .5) * .3, ph: Math.random() * 6.28, life: Math.random() * .6 + .4 });
    const count = Math.min(90, Math.floor(innerWidth / 14));
    ps = Array.from({ length: count }, () => mk(true));
    let visible = true;
    new IntersectionObserver(e => visible = e[0].isIntersecting).observe(cv);
    let mx = -999;
    addEventListener('mousemove', e => { const r = cv.getBoundingClientRect(); mx = e.clientX - r.left; }, { passive: true });
    (function draw() {
      requestAnimationFrame(draw);
      if (!visible || reduced) return;
      ctx.clearRect(0, 0, W, H);
      for (const p of ps) {
        p.y -= p.vy; p.ph += .02; p.x += p.vx + Math.sin(p.ph) * .4 + (mx > -900 ? (p.x - mx) * -.0004 : 0);
        const a = Math.max(0, Math.min(1, p.y / H)) * p.life;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
        g.addColorStop(0, `rgba(255,150,70,${a})`); g.addColorStop(1, 'rgba(232,98,42,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 6, 0, 6.28); ctx.fill();
        if (p.y < -10) Object.assign(p, mk(false));
      }
    })();
  });

  /* ---------- vídeos (com fallback generativo) ---------- */
  const hv = $('.hero__video');
  const tryPlay = (v, cb) => {
    v.addEventListener('loadeddata', () => { cb(true); }, { once: true });
    v.addEventListener('error', () => cb(false), true);
    const src = v.querySelector('source');
    if (src) src.addEventListener('error', () => cb(false));
  };
  tryPlay(hv, ok => ok && (hv.classList.add('ok'), hv.play().catch(() => {})));
  $$('.reel').forEach(r => {
    const v = $('video', r);
    tryPlay(v, ok => ok && r.classList.add('has-video'));
    v.load();
    r.addEventListener('mouseenter', () => r.classList.contains('has-video') && v.play().catch(() => {}));
    r.addEventListener('mouseleave', () => v.pause());
  });
  // em toque, toca o vídeo visível
  if (!fine) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      const v = $('video', e.target);
      if (!e.target.classList.contains('has-video')) return;
      e.isIntersecting ? v.play().catch(() => {}) : v.pause();
    }), { threshold: .6 });
    $$('.reel').forEach(r => io.observe(r));
  }

  /* ---------- carrossel arrastável ---------- */
  const rail = $('.reels__rail') || { addEventListener() {}, classList: { add() {}, remove() {} }, setAttribute() {} };
  let down = false, sx = 0, sl = 0, moved = 0;
  rail.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sl = rail.scrollLeft; moved = 0; rail.classList.add('drag'); });
  addEventListener('pointerup', () => { down = false; rail.classList.remove('drag'); });
  addEventListener('pointermove', e => { if (!down) return; moved = e.clientX - sx; rail.scrollLeft = sl - moved; });
  rail.addEventListener('wheel', e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) e.stopPropagation(); }, { passive: true });
  rail.setAttribute('data-lenis-prevent-wheel', '');

  /* ---------- acordeão de experiências ---------- */
  const xps = $$('.xp');
  xps.forEach(x => {
    const open = () => { xps.forEach(o => o.classList.toggle('is-open', o === x)); };
    x.addEventListener('mouseenter', () => innerWidth > 960 && open());
    x.addEventListener('click', open);
  });

  /* ---------- faixas reativas à velocidade (duas, em sentidos opostos) ---------- */
  const lanes = $$('.marquee__track').map(tr => {
    const row = $('.marquee__row', tr); for (let i = 0; i < 3; i++) tr.appendChild(row.cloneNode(true));
    const dir = +tr.dataset.dir || 1; return { tr, row, dir, pos: dir > 0 ? 0 : -row.offsetWidth };
  });
  let vel = 1, ly = scrollY;
  (function mq() {
    requestAnimationFrame(mq);
    const d = scrollY - ly; ly = scrollY;
    vel += (Math.min(Math.abs(d) * .35, 14) + 1 - vel) * .08;
    lanes.forEach(l => {
      const w = l.row.offsetWidth; l.pos -= l.dir * vel * .8;
      if (l.dir > 0 && -l.pos >= w) l.pos += w;
      if (l.dir < 0 && l.pos >= 0) l.pos -= w;
      l.tr.style.transform = `translate3d(${l.pos}px,0,0)`;
    });
  })();

  /* ---------- manifesto: palavras acendem no scroll ---------- */
  const mf = $('[data-words]');
  let words = [];
  window.__setManifesto = txt => { mf.innerHTML = txt.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' '); words = $$('.w', mf); paintWords(); };
  const paintWords = () => {
    const r = mf.getBoundingClientRect(), p = (innerHeight * .8 - r.top) / (r.height + innerHeight * .25);
    const k = Math.max(0, Math.min(1, p)) * words.length;
    words.forEach((w, i) => w.classList.toggle('on', i < k));
  };
  addEventListener('scroll', paintWords, { passive: true }); window.__setManifesto(mf.textContent);

  /* ---------- números ---------- */
  const countUp = el => {
    const end = +el.dataset.count, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    const o = { v: 0 };
    if (!hasGsap) { el.textContent = pre + end + suf; return; }
    gsap.to(o, { v: end, duration: 2.2, ease: 'power3.out', onUpdate: () => el.textContent = pre + Math.round(o.v) + suf });
  };
  const nio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { countUp(e.target); nio.unobserve(e.target); } }), { threshold: .6 });
  $$('[data-count]').forEach(el => nio.observe(el));


  /* ---------- videos (toque para ver, com som) ---------- */
  const vids = $$('.vid');
  vids.forEach(v => {
    const vd = $('video', v), btn = $('.vid__play', v);
    btn.addEventListener('click', () => {
      vids.forEach(o => { if (o !== v) { $('video', o).pause(); o.classList.remove('is-on'); } });
      vd.muted = false;
      vd.play().then(() => v.classList.add('is-on')).catch(() => { vd.muted = true; vd.play(); v.classList.add('is-on'); });
    });
    vd.addEventListener('click', () => { if (vd.paused) { vd.play(); v.classList.add('is-on'); } else { vd.pause(); v.classList.remove('is-on'); } });
  });
  if ('IntersectionObserver' in window) {
    const vio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) { const vd = $('video', e.target); if (!vd.paused) { vd.pause(); e.target.classList.remove('is-on'); } } }), { threshold: .2 });
    vids.forEach(v => vio.observe(v));
  }

  /* ---------- depoimentos ---------- */
  const qs = $$('.quotes blockquote'), dots = $$('.quotes__dots i');
  let qi = 0;
  const showQ = i => { qi = i; qs.forEach((q, k) => q.classList.toggle('is-on', k === i)); dots.forEach((d, k) => d.classList.toggle('on', k === i)); };
  dots.forEach((d, i) => d.addEventListener('click', () => showQ(i)));
  if (qs.length) setInterval(() => showQ((qi + 1) % qs.length), 5000);

  /* ---------- configurador de orçamento -> WhatsApp ---------- */
  const g = $('#guests'), gv = $('#gv'), send = $('#send');
  const build = () => {
    gv.textContent = g.value;
    const en = document.documentElement.lang === 'en';
    const lab = n => $(`input[name=${n}]:checked + span`).textContent.trim();
    const raw = $('input[name=tipo]:checked').value, when = $('#when').value.trim(), restr = $('#restr').value.trim();
    const tipo = lab('tipo'), loc = lab('loc');
    const aula = raw === 'Aula particular', cons = raw.startsWith('Consultoria');
    const msg = en
      ? `Hello, Chef Fabrício! I'd like a quote.\n\n• Experience: ${tipo}\n` + (cons ? '' : `• ${aula ? 'Students' : 'Guests'}: ${g.value}\n`) + `• Area: ${loc}\n` + (when ? `• Date/occasion: ${when}\n` : '') + (restr ? `• Dietary restrictions: ${restr}\n` : '')
      : `Olá, Chef Fabrício! Quero um orçamento.\n\n• Experiência: ${tipo}\n` + (cons ? '' : `• ${aula ? 'Alunos' : 'Convidados'}: ${g.value}\n`) + `• Bairro: ${loc}\n` + (when ? `• Data/ocasião: ${when}\n` : '') + (restr ? `• Restrições alimentares: ${restr}\n` : '');
    send.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  };
  if ($('#builder')) { $('#builder').addEventListener('input', build); build(); }


  if (hasGsap) {
    $('.logo').addEventListener('mouseenter', () => fdWiggle($('.fd--nav')));
  }
  /* ---------- animações de scroll (GSAP) ---------- */
  if (hasGsap && !reduced) {
    gsap.utils.toArray('.h2, .eyebrow').forEach(el => {
      if (el.closest('.hero')) return;
      gsap.from(el, { y: 50, opacity: 0, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    gsap.from('.pains li', { y: 40, opacity: 0, stagger: .15, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.pains', start: 'top 85%' } });
    gsap.from('.step', { y: 80, opacity: 0, clearProps: 'transform,opacity', stagger: .15, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.steps__list', start: 'top 85%' } });
    gsap.from('.xcard', { y: 80, opacity: 0, clearProps: 'transform,opacity', stagger: .12, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.exp__grid', start: 'top 85%' } });
    gsap.from('.fbq, .moments img', { y: 60, opacity: 0, clearProps: 'transform,opacity', stagger: .12, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.feedbacks', start: 'top 88%' } });
    gsap.from('.reel', { x: 160, opacity: 0, clearProps: 'transform,opacity', stagger: .1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.reels__rail', start: 'top 85%' } });
    gsap.from('.ticks li', { x: -30, opacity: 0, stagger: .08, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.proof__cols', start: 'top 80%' } });
    gsap.from('.incl li', { x: -30, opacity: 0, stagger: .08, duration: .9, scrollTrigger: { trigger: '.incl', start: 'top 85%' } });
    gsap.from('.builder', { y: 80, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.builder', start: 'top 90%' } });
    gsap.from('.acc details', { y: 30, opacity: 0, stagger: .07, duration: .9, scrollTrigger: { trigger: '.acc', start: 'top 85%' } });
    gsap.from('.final .line > span', { yPercent: 115, duration: 1.4, stagger: .15, ease: 'expo.out', scrollTrigger: { trigger: '.mega', start: 'top 85%' } });
    gsap.from('.ph', { y: 70, opacity: 0, scale: .94, clearProps: 'transform,opacity', stagger: .12, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.about__photos', start: 'top 82%' } });
    gsap.from('.dish', { y: 60, opacity: 0, clearProps: 'transform,opacity', stagger: .08, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.dishes__grid', start: 'top 85%' } });
    gsap.to('.ph--a img', { yPercent: -6, ease: 'none', scrollTrigger: { trigger: '.about__photos', start: 'top bottom', end: 'bottom top', scrub: true } });
    // simbolo grande monta conforme a rolagem; o do rodape monta ao aparecer
    const big = $('.fd--big'); const bp = fdParts(big); fdPrep(bp);
    const stl = gsap.timeline({ scrollTrigger: { trigger: '.final', start: 'top 72%', end: 'top 18%', scrub: .7 } });
    stl.to([bp.c1, bp.c2], { strokeDashoffset: 0, stagger: .1 }, 0).from(bp.knife, { y: -90, opacity: 0 }, .15).from(bp.spoon, { x: -60, opacity: 0 }, .25).from(bp.fork, { x: -60, opacity: 0 }, .35).from(bp.pin, { y: -100, opacity: 0 }, .3)
       .to([bp.p1, bp.p2], { strokeDashoffset: 0, stagger: .1 }, .45);
    gsap.from('.sc', { y: 70, opacity: 0, clearProps: 'transform,opacity', stagger: .1, duration: 1.1, ease: 'expo.out', scrollTrigger: { trigger: '.social__grid', start: 'top 88%' } });
    // parallax
    gsap.to('.arch img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero__copy', { yPercent: -12, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'center top', end: 'bottom top', scrub: true } });
    gsap.to('.stamp', { y: -80, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
})();

/* recalcula os gatilhos de rolagem quando as fotos terminam de carregar (evita seções "vazias") */
(() => {
  if (typeof ScrollTrigger === 'undefined') return;
  let t; const refresh = () => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 150); };
  addEventListener('load', refresh);
  document.querySelectorAll('img').forEach(i => { if (!i.complete) i.addEventListener('load', refresh); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();
