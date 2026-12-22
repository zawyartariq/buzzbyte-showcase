// BuzzByte showcase: the 3D shop builds itself on load, then scroll switches its lights on.
(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width: 699px)').matches;
  const set = small ? 'm' : 'd';
  const step = small ? 2 : 1;              // mobile set holds odd frames only
  const LAST = 120, INTRO_END = 52;        // 1..52 = walls go up; 52..120 = awning, sign, website, lights
  const canvas = document.getElementById('shop');
  const ctx = canvas.getContext('2d');
  const story = document.querySelector('.story');
  const stageEl = document.querySelector('.stage');
  const tags = [...document.querySelectorAll('.tags li')];
  const frames = new Map();
  const src = n => `${set}-${String(n).padStart(4, '0')}.webp`;
  const snap = n => { n = Math.round(Math.min(LAST, Math.max(1, n))); return step === 2 && n % 2 === 0 ? n - 1 : n; };

  function size() {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    shown = -1; draw(current);
  }

  function load(n) {
    n = snap(n);
    if (frames.has(n)) return frames.get(n);
    const img = new Image(); img.decoding = 'async'; img.src = src(n);
    const p = img.decode().then(() => img, () => null);
    frames.set(n, p); p.then(i => { if (i) ready.set(n, i); if (snap(current) === n) { shown = -1; draw(current); } });
    return p;
  }
  const ready = new Map();

  let current = reduce ? LAST : 1, shown = -1;
  function draw(n) {
    n = snap(n);
    // nearest frame already decoded, so a slow network never shows a blank stage
    let f = n, d = 0;
    while (!ready.has(f) && d < LAST) { d += step; f = ready.has(n - d) ? n - d : n + d; }
    const img = ready.get(f);
    if (!img || f === shown) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    shown = f;
  }

  // load order: last frame first (hero poster), then the intro, then the rest
  const order = [LAST, 1];
  for (let i = 1; i <= LAST; i += step) order.push(i);
  (async () => { for (const n of order) { await load(n); } })();

  // intro: play 1 -> 52 once, unless the visitor already scrolled
  let introDone = reduce;
  if (!reduce) {
    const t0 = performance.now() + 250;
    const tick = now => {
      if (introDone) return;
      const t = Math.max(0, Math.min(1, (now - t0) / 1900));
      current = 1 + (INTRO_END - 1) * (1 - Math.pow(1 - t, 3));
      draw(current);
      if (t < 1) requestAnimationFrame(tick); else { introDone = true; onScroll(); }
    };
    Promise.all([load(1), load(INTRO_END)]).then(() => requestAnimationFrame(tick));
  }

  // scroll scrub
  let ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const r = story.getBoundingClientRect();
      const span = r.height - innerHeight;
      const p = Math.max(0, Math.min(1, -r.top / span));
      root.classList.toggle('scrolled', p > 0.02);
      if (reduce) return;
      if (p > 0.01) introDone = true;
      if (introDone) {
        const target = INTRO_END + (LAST - INTRO_END) * Math.min(1, p / 0.85);
        current = target; draw(current);
      }
      const lit = Math.max(0, Math.min(1, (current - 98) / 18));
      stageEl.style.setProperty('--lit', lit.toFixed(3));
      stageEl.classList.toggle('is-lit', lit > 0.55);
      tags.forEach((el, i) => el.classList.toggle('on', p > 0.5 + i * 0.07));
    });
  }

  if (reduce) { load(LAST).then(() => draw(LAST)); stageEl.classList.add('is-lit'); stageEl.style.setProperty('--lit', 1); tags.forEach(t => t.classList.add('on')); }
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', size);
  size();

  // section reveals
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));
  // motion layer: scroll progress + magnetic buttons (mouse only), off with reduced motion
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const bar = document.createElement('div'); bar.className = 'progress'; document.body.append(bar);
    if (!CSS.supports('animation-timeline: scroll()')) { let q = 0; addEventListener('scroll', () => { if (q) return; q = requestAnimationFrame(() => { q = 0; const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (m > 0 ? scrollY / m : 0) + ')'; }); }, { passive: true }); }
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.querySelectorAll('.btn').forEach(b => {
      b.classList.add('mag');
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * 10 + 'px'); b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * 8 + 'px'); });
      b.addEventListener('pointerleave', () => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); });
    });
  }
})();
