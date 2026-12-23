// BuzzByte premium runtime: intro, Lenis + GSAP ScrollTrigger film, hash-routed views with a curtain, lazy 3D hero.
(() => {
  const d = document, H = d.documentElement, W = window;
  const R = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const base = d.currentScript ? d.currentScript.src.replace(/[^/]*$/, '') : 'p/';
  const g = W.gsap, ST = W.ScrollTrigger, Split = W.SplitText;
  const intro = d.querySelector('.p-intro');
  const ease = 'expo.out';
  if (!g) { intro && intro.remove(); H.classList.add('p-ready'); return; } // libraries failed: plain page
  g.registerPlugin(ST); if (Split) g.registerPlugin(Split);

  // ---------- smooth scroll ----------
  let lenis = null;
  if (!R && W.Lenis) {
    lenis = new W.Lenis({ lerp: 0.09, smoothWheel: true, syncTouch: false });
    lenis.on('scroll', ST.update);
    g.ticker.add(t => lenis.raf(t * 1000)); g.ticker.lagSmoothing(0);
  }
  const toTop = (el) => { const y = el ? el.getBoundingClientRect().top + scrollY - 80 : 0; lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y); };

  // ---------- 3D hero (lazy) ----------
  let gl = null, glWant = false;
  const cv = d.querySelector('.p-gl');
  const nav = navigator, low = (nav.deviceMemory && nav.deviceMemory <= 4) || (nav.hardwareConcurrency && nav.hardwareConcurrency <= 4);
  const can3d = () => {
    if (!cv || R || (nav.connection && nav.connection.saveData) || (nav.deviceMemory && nav.deviceMemory < 2)) return false;
    try { const c = d.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true }); if (!c) return false;
      const i = c.getExtension('WEBGL_debug_renderer_info'), r = i ? String(c.getParameter(i.UNMASKED_RENDERER_WEBGL)) : '';
      c.getExtension('WEBGL_lose_context')?.loseContext();
      return !/swiftshader|llvmpipe|software|basic render/i.test(r); // software GPU: poster only
    } catch (e) { return false; } };
  function load3d() {
    if (!can3d()) return;
    import(base + 'hero3d.min.js').then(m => {
      gl = m.mount(cv, { niche: H.dataset.niche, accent: H.dataset.accent, reduced: R, low, onSlow: () => { cv.classList.remove('on'); const k = gl; gl = null; setTimeout(() => k && k.destroy(), 0); } });
      cv.classList.add('on'); if (glWant) gl.intro && gl.intro();
    }).catch(() => {});
  }

  // ---------- text helpers ----------
  const splitLines = (el) => {
    if (!Split || el._split) return el._split;
    el._split = new Split(el, { type: 'lines', mask: 'lines', linesClass: 'ln' }); return el._split;
  };

  // ---------- text effects: scramble-decode and a rolling kicker ----------
  const AR = /[\u0600-\u06FF]/, GL = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789/#';
  function scramble(el, to, dur = .9) {
    if (R) { el.textContent = to; return; }
    if (AR.test(to)) { el.textContent = to; return g.fromTo(el, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: .6, ease }); }
    const o = { p: 0 };
    return g.to(o, { p: 1, duration: dur, ease: 'power2.out', onUpdate: () => {
      const n = Math.floor(o.p * to.length);
      el.textContent = to.slice(0, n) + [...to.slice(n)].map(ch => ch === ' ' ? ' ' : GL[(Math.random() * GL.length) | 0]).join('');
    }, onComplete: () => (el.textContent = to) });
  }
  function rollKicker(el) {
    const first = el.textContent, list = (el.dataset.roll || '').split('|').filter(s => s && !/⟦/.test(s));
    if (R || !list.length) return;
    const all = [...list, first]; let i = 0;
    const tick = () => { if (!el.isConnected) return; scramble(el, all[i++ % all.length], .7); setTimeout(tick, 2600); };
    setTimeout(tick, 2400);
  }
  function wordPunch(el) {
    if (!el || R) return;
    el.innerHTML = el.innerHTML.split(/(<[^>]+>)/).map(p => p.startsWith('<') ? p : p.replace(/(\S+)/g, '<span class="pw">$1</span>')).join('');
    g.from(el.querySelectorAll('.pw'), { scale: 1.6, autoAlpha: 0, filter: 'blur(10px)', duration: .7, stagger: .09, ease: 'back.out(1.6)', scrollTrigger: { trigger: el, start: 'top 85%' } });
  }

  // ---------- hero entrance (the end of the intro) ----------
  let heroIn = false;
  function heroEnter(fast) {
    if (heroIn) return; heroIn = true; glWant = true; gl && gl.intro && gl.intro();
    H.classList.add('p-ready');
    const hero = d.querySelector('.p-hero'); if (!hero || R) return;
    const tl = g.timeline({ defaults: { ease, duration: fast ? .8 : 1.3 } });
    const big = hero.querySelector('.p-h1'), s = big && splitLines(big);
    if (s) tl.from(s.lines, { yPercent: 110, stagger: .08 }, 0);
    tl.from(hero.querySelectorAll('.p-kick,.p-sub,.p-cta,.p-hero-foot'), { y: 24, autoAlpha: 0, stagger: .07, duration: 1 }, .25);
    tl.from(hero.querySelector('.p-stage'), { scale: 1.12, duration: 2.2 }, 0);
    const kt = hero.querySelector('.p-kt'); kt && rollKicker(kt);
  }

  // ---------- intro ----------
  function runIntro() {
    if (!intro) return heroEnter(true);
    if (H.classList.contains('no-intro')) { intro.remove(); return heroEnter(true); }
    const n = intro.querySelector('.p-intro-n'), bar = intro.querySelector('.p-intro-bar i');
    const nm = intro.querySelector('.p-intro-name'); const arab = /[\u0600-\u06FF]/.test(nm.textContent); // Arabic letters must stay joined: split by word
    nm.innerHTML = (arab ? nm.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) ? ' ' : w) : [...nm.textContent]).map(ch => ch === ' ' ? '<i> </i>' : '<span>' + ch.replace(/[&<>]/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x])) + '</span>').join('');
    const chars = nm.querySelectorAll('span');
    const st = { v: 0 }; let done = false;
    const tl = g.timeline();
    tl.from(chars, { yPercent: 120, rotate: 6, stagger: .035, duration: 1, ease }, 0)
      .to(st, { v: 100, duration: 1.9, ease: 'power2.inOut', onUpdate: () => { n.textContent = String(Math.round(st.v)).padStart(3, '0'); bar.style.transform = `scaleX(${st.v / 100})`; } }, 0)
      .add(() => finish(), '+=.15');
    function finish(skipped) {
      if (done) return; done = true; tl.kill();
      try { sessionStorage.setItem('pi-' + H.dataset.site, '1'); } catch (e) {}
      g.timeline({ onComplete: () => intro.remove() })
        .to(intro.querySelectorAll('.p-intro-name, .p-intro-foot, .p-intro-skip'), { autoAlpha: 0, y: -30, duration: skipped ? .25 : .5, ease: 'power2.in' })
        .to(intro, { clipPath: 'inset(0 0 100% 0)', duration: skipped ? .6 : 1.1, ease: 'expo.inOut' }, '-=.1')
        .add(() => heroEnter(skipped), '-=.6');
    }
    intro.querySelector('.p-intro-skip').addEventListener('click', () => finish(true));
    addEventListener('keydown', e => { if (e.key === 'Escape') finish(true); }, { once: true });
  }

  // ---------- per-view scroll film (built when a view opens, reverted when it closes) ----------
  const setups = {
    home(v) {
      const hero = v.querySelector('.p-hero');
      if (hero) ST.create({ trigger: hero, start: 'top top', end: '+=70%', pin: true, pinSpacing: true, scrub: true,
        onUpdate: s => { gl && gl.setProgress && gl.setProgress(s.progress); },
        animation: g.timeline().to(hero.querySelector('.p-hero-in'), { yPercent: -18, autoAlpha: 0, ease: 'none' }, .25).to(hero.querySelector('.p-veil'), { opacity: .85, ease: 'none' }, 0) });
      const mq = v.querySelector('.p-marq-t');
      if (mq) { const tw = g.to(mq, { xPercent: -50, repeat: -1, duration: 28, ease: 'none' });
        ST.create({ trigger: mq, start: 'top bottom', end: 'bottom top', onUpdate: s => { const k = 1 + Math.min(4, Math.abs(s.getVelocity()) / 400); g.to(tw, { timeScale: s.direction < 0 ? -k : k, duration: .3, overwrite: true }); } }); }
      const mani = v.querySelector('[data-scrub]');
      if (mani) g.fromTo(mani.querySelectorAll('.w > span'), { opacity: .14 }, { opacity: 1, stagger: .5, ease: 'none', scrollTrigger: { trigger: mani, start: 'top 80%', end: 'bottom 45%', scrub: true } });
      const hs = v.querySelector('.p-hs'), track = hs && hs.querySelector('.p-track');
      if (track) {
        const dist = () => Math.max(0, track.scrollWidth - track.parentNode.clientWidth);
        const nb = hs.querySelector('.p-hs-n b'), cards = track.querySelectorAll('.p-card:not(.p-card-end)');
        const rtl = H.dir === 'rtl';
        g.to(track, { x: () => (rtl ? 1 : -1) * dist(), ease: 'none', scrollTrigger: { trigger: hs, start: 'top top', end: () => '+=' + dist(), pin: hs.querySelector('.p-hs-pin'), scrub: .6, invalidateOnRefresh: true,
          onUpdate: s => { if (nb) nb.textContent = String(Math.min(cards.length, 1 + Math.floor(s.progress * cards.length))).padStart(2, '0'); } } });
        cards.forEach(c => { const img = c.querySelector('img'); if (img) g.fromTo(img, { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: hs, start: 'top top', end: () => '+=' + dist(), scrub: true } }); });
      }
      const num = v.querySelector('[data-count]');
      if (num) { const to = +num.dataset.count, o = { v: 0 }; g.to(o, { v: to, duration: 1.6, ease: 'power3.out', onUpdate: () => (num.textContent = o.v.toFixed(1)), scrollTrigger: { trigger: num, start: 'top 85%', once: true } }); }
      const sl = v.querySelectorAll('.p-steplist li');
      sl.forEach(li => g.from(li.querySelector('.p-sn'), { yPercent: 100, autoAlpha: 0, duration: 1, ease, scrollTrigger: { trigger: li, start: 'top 82%' } }));
    },
  };
  function common(v) {
    v.querySelectorAll('.p-close-t').forEach(el => { if (!el._pw) { el._pw = 1; wordPunch(el); } else g.from(el.querySelectorAll('.pw'), { scale: 1.6, autoAlpha: 0, filter: 'blur(10px)', duration: .7, stagger: .09, ease: 'back.out(1.6)', scrollTrigger: { trigger: el, start: 'top 85%' } }); });
    v.querySelectorAll('.p-vhead .p-kick').forEach(el => { const t = el.dataset.t || (el.dataset.t = el.textContent); scramble(el, t, .8); });
    v.querySelectorAll('[data-split], .p-h2, .p-vt').forEach(el => {
      if (el.closest('.p-hero') || el.classList.contains('p-close-t')) return; const s = splitLines(el); if (!s) return;
      g.from(s.lines, { yPercent: 105, stagger: .08, duration: 1.1, ease, scrollTrigger: { trigger: el, start: 'top 88%' } });
    });
    v.querySelectorAll('[data-r], .p-svclist li, .view:not([data-view=home]) section > .wrap > *').forEach(el => {
      g.from(el, { y: 40, autoAlpha: 0, duration: 1, ease, scrollTrigger: { trigger: el, start: 'top 90%' } });
    });
    v.querySelectorAll('figure img').forEach(img => {
      const f = img.closest('figure'); if (!f || f.closest('.p-hs')) return;
      g.fromTo(f, { clipPath: 'inset(18% 8% 18% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease, scrollTrigger: { trigger: f, start: 'top 88%' } });
    });
  }

  // ---------- router ----------
  const views = [...d.querySelectorAll('.view')], names = views.map(v => v.dataset.view);
  const curtain = d.querySelector('.p-curtain');
  let cur = null, ctx = null, busy = false;
  function parse() {
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('/')) { const n = h.slice(1).split('/')[0] || 'home'; return { v: names.includes(n) ? n : 'home' }; }
    const el = h && d.getElementById(h);
    if (el && h !== 'main') { const vv = el.closest('.view'); return { v: vv ? vv.dataset.view : cur || 'home', el }; }
    return { v: cur || 'home', keep: true };
  }
  function mark(n) {
    d.querySelectorAll('[data-route]').forEach(a => a.dataset.route === n ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const v = views[names.indexOf(n)]; if (v && v.dataset.title) d.title = v.dataset.title;
  }
  function open(n, el) {
    views.forEach(v => (v.hidden = v.dataset.view !== n));
    cur = n; mark(n);
    if (ctx) ctx.revert();
    const v = views[names.indexOf(n)];
    toTop(el);
    if (!R) ctx = g.context(() => { (setups[n] || (() => {}))(v); common(v); }, v);
    requestAnimationFrame(() => { ST.refresh(); if (el) toTop(el); });
    if (n === 'home') { cv && gl && gl.setProgress && gl.setProgress(0); }
  }
  function go(first) {
    const p = parse();
    if (p.keep && !first) return;
    if (p.v === cur) { if (p.el) lenis ? lenis.scrollTo(p.el, { offset: -80 }) : p.el.scrollIntoView({ behavior: 'smooth' }); else if (!first) lenis ? lenis.scrollTo(0) : scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (first || R || !curtain) return open(p.v, p.el);
    if (busy) return; busy = true;
    const [a, b2] = curtain.children;
    const tl = g.timeline({ onComplete: () => { busy = false; g.set(curtain, { visibility: 'hidden' }); } })
      .set(curtain, { visibility: 'visible' })
      .fromTo([b2, a], { yPercent: 100 }, { yPercent: 0, duration: .55, stagger: .08, ease: 'expo.in' })
      .add(() => open(p.v, p.el))
      .to([a, b2], { yPercent: -100, duration: .75, stagger: .08, ease: 'expo.out' }, '+=.05');
    setTimeout(() => { if (busy) tl.progress(1); }, 2200); // frames throttled (background tab): finish anyway
  }
  addEventListener('hashchange', () => go(false));
  // "Book this": the router opens Book, site.js pre-selects the service in the form
  d.addEventListener('click', e => { const a = e.target.closest('a[href^="#/book"][data-pick]'); if (!a) return;
    setTimeout(() => { const f = d.querySelector('.form'); if (!f) return; const sel = [...f.querySelectorAll('select')].find(s => [...s.options].some(o => o.text === a.dataset.pick)); if (sel) sel.value = a.dataset.pick; }, 700); });

  // header goes solid after the hero
  const top = d.querySelector('.p-top');
  if (top) ST.create({ start: 80, end: 'max', onToggle: s => top.classList.toggle('solid', s.isActive) });

  go(true);
  load3d();
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(() => { runIntro(); ST.refresh(); }); else runIntro();
  setTimeout(() => { if (!heroIn) { intro && intro.remove(); heroEnter(true); } }, 6000); // never trap anyone behind the intro
})();
