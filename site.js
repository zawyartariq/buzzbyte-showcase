// BuzzByte Site Builder: shared behaviour.
// - reveal on scroll
// - visit + WhatsApp/call/map click counts (BuzzByte Pulse, no cookies, nothing personal)
// - booking / photo-quote form: saves the booking, uploads photos, then opens WhatsApp with everything written out
(() => {
  const html = document.documentElement;
  const PULSE = html.dataset.pulse, SITE = html.dataset.site;
  const device = matchMedia('(max-width: 860px)').matches ? 'mobile' : 'desktop';

  const io = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.reveal').forEach(el => io ? io.observe(el) : el.classList.add('in'));

  // ---- counts ----
  function track(type) {
    if (!PULSE) return;
    try {
      fetch(PULSE, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({ k: 'event', site: SITE, type, path: location.pathname, ref: document.referrer ? new URL(document.referrer).hostname : '', device }) });
    } catch (e) { /* counting must never break the page */ }
  }
  const visitKey = 'bb-visit-' + SITE;
  if (!sessionStorage.getItem(visitKey)) { sessionStorage.setItem(visitKey, '1'); track('visit'); }
  document.addEventListener('click', e => { const a = e.target.closest('[data-track]'); if (a) track(a.dataset.track); });

  // 3D hero: play the Blender frames once when visible, then hold the last frame
  const cv = document.querySelector('canvas.scene3d');
  if (cv) {
    const small = matchMedia('(max-width: 699px)').matches, step = small ? 2 : 1, LAST = +cv.dataset.last;
    const set = small ? 'm' : 'd', ctx = cv.getContext('2d'), imgs = {};
    const nums = []; for (let n = 1; n <= LAST; n += step) nums.push(n);
    const src = n => `${cv.dataset.frames}/${set}/${String(n).padStart(4, '0')}.webp`;
    const get = n => imgs[n] || (imgs[n] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src(n); }));
    const draw = i => { if (!i) return; if (cv.width !== i.width) { cv.width = i.width; cv.height = i.height; } ctx.clearRect(0, 0, cv.width, cv.height); ctx.drawImage(i, 0, 0); };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lastN = nums[nums.length - 1];
    async function play() {
      if (reduce) return draw(await get(lastN));
      await Promise.all(nums.map(get));           // ~1-3 MB, loads in parallel
      const t0 = performance.now();
      const tick = async now => { const k = Math.min(nums.length - 1, Math.floor((now - t0) / (1000 / 30) / step * 1)); draw(await get(nums[k])); if (k < nums.length - 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    get(nums[0]).then(draw);
    const o = new IntersectionObserver(es => { if (es[0].isIntersecting) { o.disconnect(); play(); } }); o.observe(cv);
  }

  // ---- motion layer (all of it skipped with reduced motion) ----
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!calm) {
    // kinetic headline: wrap each word so it can rise in
    const h1 = document.querySelector('.hero h1');
    if (h1 && !h1.querySelector('a,svg')) {
      let i = 0;
      const wrap = node => [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(w => {
            if (!w) return;
            if (/^\s+$/.test(w)) return frag.append(w);
            const o = document.createElement('span'); o.className = 'w'; o.setAttribute('aria-hidden', 'true');
            const s = document.createElement('span'); s.style.setProperty('--i', i++); s.textContent = w; o.append(s); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) wrap(n);
      });
      h1.setAttribute('aria-label', h1.textContent.trim()); wrap(h1); h1.classList.add('kin');
    }
    // scroll progress line
    const bar = document.createElement('div'); bar.className = 'progress'; document.body.append(bar);
    if (!CSS.supports('animation-timeline: scroll()')) {
      let q = 0; addEventListener('scroll', () => { if (q) return; q = requestAnimationFrame(() => { q = 0;
        const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${m > 0 ? scrollY / m : 0})`; }); }, { passive: true });
    }
    // magnetic buttons (mouse only)
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      document.querySelectorAll('.hero .btn, .cta .btn, .form .btn').forEach(b => {
        b.classList.add('mag');
        b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect();
          b.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * 10 + 'px'); b.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * 8 + 'px'); });
        b.addEventListener('pointerleave', () => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); });
      });
    }
    // rating counters: count up from zero when they come into view
    const nums = document.querySelectorAll('.rating b, .big-rating b, .rating span[dir=ltr], .big-rating span[dir=ltr]');
    const co = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; co.unobserve(e.target);
      const el = e.target, end = parseFloat(el.textContent.replace(/,/g, '')), dec = /\./.test(el.textContent) ? 1 : 0, txt = el.textContent;
      if (!isFinite(end)) return;
      const t0 = performance.now(), D = 1100;
      const tick = now => { const k = Math.min(1, (now - t0) / D), v = end * (1 - Math.pow(1 - k, 3));
        el.textContent = k < 1 ? v.toFixed(dec) : txt; if (k < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }), { threshold: .6 });
    nums.forEach(n => co.observe(n));
  }
  // before/after slider (works with reduced motion too)
  document.addEventListener('input', e => { const r = e.target; if (r.matches('.compare input')) r.parentElement.style.setProperty('--pos', r.value + '%'); });

  const form = document.querySelector('.form');
  if (!form) return;
  // drop zone highlight
  const drop = form.querySelector('.drop');
  if (drop) {
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
    drop.addEventListener('drop', e => { e.preventDefault(); const fi = form.querySelector('input[type=file]'); if (fi && e.dataTransfer.files.length) { fi.files = e.dataTransfer.files; fi.dispatchEvent(new Event('change')); } });
  }
  // ---- booking calendar: day -> free times (Pulse gives counts only) ----
  const slotBox = form.querySelector('.fld.slot');
  let slot = null;
  if (slotBox) {
    const K = JSON.parse(slotBox.dataset.booking), dayIn = slotBox.querySelector('input[type=date]'), grid = slotBox.querySelector('.slots'), hint = slotBox.querySelector('.hint'), note = hint.textContent;
    const zoned = (d = new Date()) => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: K.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(d).map(x => [x.type, x.value])); return { day: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}` }; };
    const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; }, toHm = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
    const now = zoned(), last = new Date(Date.parse(now.day + 'T12:00:00Z') + K.ahead * 864e5).toISOString().slice(0, 10);
    dayIn.min = now.day; dayIn.max = last;
    async function load() {
      const day = dayIn.value; grid.textContent = ''; hint.textContent = note; slot = null;
      if (!day) return;
      if (!K.days.includes(new Date(day + 'T12:00:00Z').getUTCDay())) { hint.textContent = K.closed; return; }
      let taken = {};
      if (PULSE) { try { const j = await (await fetch(`${PULSE}?a=slots&site=${encodeURIComponent(SITE)}&day=${day}`)).json(); if (j.ok) taken = j.taken; } catch (e) { /* show all times */ } }
      if (dayIn.value !== day) return;
      grid.textContent = '';
      for (let t = toMin(K.open); t + K.length <= toMin(K.close); t += K.step) {
        if ((K.breaks || []).some(([x, y]) => t + K.length > toMin(x) && t < toMin(y))) continue; // lunch break
        const hm = toHm(t), full = (taken[hm] || 0) >= K.perSlot, past = day === now.day && hm <= zoned().hm;
        const b = document.createElement('button'); b.type = 'button'; b.className = 'tm'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', 'false'); b.dir = 'ltr';
        b.textContent = hm; b.disabled = full || past; if (full) b.title = K.full;
        b.addEventListener('click', () => { grid.querySelectorAll('.tm').forEach(x => x.setAttribute('aria-checked', String(x === b))); slot = hm; slotBox.querySelector('.err')?.remove(); });
        grid.append(b);
      }
      if (!grid.querySelector('.tm:not(:disabled)')) hint.textContent = K.full;
    }
    dayIn.addEventListener('change', load);
    slotBox.calLink = time => {
      const day = dayIn.value.replace(/-/g, ''), end = toHm(toMin(time) + K.length);
      const q = new URLSearchParams({ action: 'TEMPLATE', text: K.title, dates: `${day}T${time.replace(':', '')}00/${day}T${end.replace(':', '')}00`, ctz: K.tz, location: K.loc || '', details: K.calNote });
      return 'https://calendar.google.com/calendar/render?' + q;
    };
    slotBox.K = K; slotBox.reload = load;
  }

  let opened = false;
  form.addEventListener('focusin', () => { if (!opened) { opened = true; track('quote_open'); } });

  // ---- photos: preview, then shrink to ~1280px JPEG before upload ----
  const fileInput = form.querySelector('input[type=file]');
  fileInput?.addEventListener('change', () => {
    const box = fileInput.parentElement.querySelector('.thumbs'); box.textContent = '';
    [...fileInput.files].slice(0, 6).forEach(f => { const img = new Image(); img.alt = f.name; img.src = URL.createObjectURL(f); box.append(img); });
  });
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.78).split(',')[1];
  }

  const digits = v => v.replace(/[^\d]/g, '');
  function waNumber(v) { // customer's number in international form, for reminders
    let d = digits(v); const cc = form.dataset.cc || '';
    if (!d) return '';
    if (d.startsWith('00')) d = d.slice(2);
    else if (d.startsWith('0')) d = cc + d.slice(1);
    else if (cc && !d.startsWith(cc) && d.length <= 9) d = cc + d;
    return d;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    form.querySelectorAll('.err').forEach(x => x.remove());
    let bad = null;
    form.querySelectorAll('[required]').forEach(el => {
      const ok = el.value.trim() !== '';
      el.setAttribute('aria-invalid', String(!ok));
      if (!ok) {
        const m = document.createElement('span'); m.className = 'err'; m.id = el.id + '-err'; m.textContent = form.dataset.required;
        el.setAttribute('aria-describedby', m.id); el.after(m); bad = bad || el;
      }
    });
    if (slotBox && slotBox.querySelector('input[type=date]').value && !slot) {
      const m = document.createElement('span'); m.className = 'err'; m.textContent = slotBox.K.pick; slotBox.querySelector('.slots').after(m); bad = bad || slotBox.querySelector('.tm:not(:disabled)') || slotBox.querySelector('input');
    }
    if (bad) { bad.focus(); return; }

    const fields = {}, lines = [form.dataset.intro, ''];
    let remind = false, day = '';
    form.querySelectorAll('.fld').forEach(f => {
      const el = f.querySelector('input,select,textarea'); if (!el || el.type === 'file') return;
      const label = (f.querySelector('label,.lab')?.textContent || '').replace('*', '').trim();
      if (el.type === 'checkbox') { if (el.checked) { remind = true; lines.push(`✓ ${label}`); } return; }
      const v = el.value.trim(); if (!v) return;
      fields[label] = v; if (el.type === 'date') day = v;
      lines.push(`${label}: ${v}`);
      if (f === slotBox && slot) { fields[slotBox.K.time] = slot; lines.push(`${slotBox.K.time}: ${slot}`); }
    });

    // open the WhatsApp tab now (inside the click) so pop-up blockers allow it, then fill it in
    const win = window.open('about:blank', '_blank');
    const btn = form.querySelector('button[type=submit]'), label = btn.innerHTML;
    btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = form.dataset.sending;

    const files = fileInput ? [...fileInput.files].slice(0, 6) : [];
    let links = [];
    if (PULSE) {
      try {
        const photos = await Promise.all(files.map(async f => ({ data: await shrink(f) })));
        const val = id => form.querySelector(`[name=${id}]`)?.value.trim() || '';
        const r = await fetch(PULSE, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({
          k: 'booking', site: SITE, path: location.pathname, device, name: val('name'), phone: waNumber(val('phone')), car: val('car'),
          fields, photos, day, time: slot || '', perSlot: slotBox?.K.perSlot, remind, remindMonths: Number(form.dataset.remindMonths) || 6 }) });
        const j = await r.json(); if (j.ok) links = j.photos || [];
        if (j.error === 'full') { // someone booked that time first: stay on the page and pick again
          win?.close(); btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = label;
          await slotBox.reload(); slotBox.querySelector('.hint').textContent = slotBox.K.taken; slotBox.querySelector('.slots').focus?.(); return;
        }
      } catch (err) { /* booking still goes through WhatsApp below */ }
    }
    if (links.length) lines.push('', `${form.dataset.photosLabel}:`, ...links);
    else if (files.length) lines.push('', form.dataset.attachLine.replace('{n}', files.length));

    const url = `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(lines.join('\n'))}`;
    track('whatsapp');
    if (win && !win.closed) win.location.href = url; else location.href = url;
    btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = label;
    if (slotBox && slot) { // offer the calendar link on the page they come back to
      const h = slotBox.querySelector('.hint'); h.textContent = slotBox.K.sent + ' ';
      const a = document.createElement('a'); a.href = slotBox.calLink(slot); a.target = '_blank'; a.rel = 'noopener'; a.className = 'cal'; a.textContent = slotBox.K.addCal; h.append(a);
    }
  });
})();

// hero background video: phones get the portrait cut; skipped for reduced motion / data saver; paused off screen
(() => {
  const v = document.querySelector('.hero-bg video'); if (!v) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;
  const src = matchMedia('(orientation: portrait)').matches && v.dataset.m ? v.dataset.m : v.dataset.d;
  const go = () => { v.src = src; v.addEventListener('playing', () => v.classList.add('on'), { once: true }); v.play().catch(() => {}); };
  window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 400);
  new IntersectionObserver(([e]) => { if (!v.src) return; e.isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(v);
})();

// v2 motion: story steps, service tilt + hover video, review stagger
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, fine = matchMedia('(pointer: fine)').matches;
  // how a job works: the step in the middle of the screen drives the sticky picture
  document.querySelectorAll('.story').forEach(st => {
    const lis = [...st.querySelectorAll('.step-list li')], imgs = [...st.querySelectorAll('.story-vis img')], n = st.querySelector('.big-n');
    const set = i => { lis.forEach((l, j) => l.classList.toggle('on', j === i)); imgs.forEach((m, j) => m.classList.toggle('on', j === i)); if (n) n.textContent = i + 1; };
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && set(lis.indexOf(e.target))), { rootMargin: '-45% 0px -45% 0px' });
    lis.forEach(l => io.observe(l));
  });
  document.querySelectorAll('.reviews .quotes li').forEach((l, i) => l.style.setProperty('--n', i % 3));
  if (calm) return;
  document.querySelectorAll('.svc.with-img li').forEach(li => {
    const v = li.querySelector('video');
    const play = () => { if (!v) return; if (!v.src) v.src = v.dataset.src; v.play().then(() => li.classList.add('play')).catch(() => {}); };
    const stop = () => { if (v) { v.pause(); li.classList.remove('play'); } };
    if (fine) {
      li.addEventListener('pointermove', e => { const r = li.getBoundingClientRect(); li.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 8 + 'deg'); li.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg'); });
      li.addEventListener('pointerenter', play);
      li.addEventListener('pointerleave', () => { li.style.setProperty('--rx', 0); li.style.setProperty('--ry', 0); stop(); });
    } else if (v && !navigator.connection?.saveData) { // phones: play the clip of the card in the middle of the screen
      new IntersectionObserver(([e]) => e.isIntersecting ? play() : stop(), { rootMargin: '-35% 0px -35% 0px' }).observe(li);
    }
  });
})();

// mobile tab bar: active tab follows the section on screen; hides while the keyboard is open
(() => {
  const bar = document.querySelector('.tabbar'); if (!bar) return;
  const tabs = [...bar.querySelectorAll('a[data-sec]')], secs = tabs.map(a => document.getElementById(a.dataset.sec));
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; tabs.forEach(a => a.classList.toggle('on', a.dataset.sec === e.target.id)); }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => s && io.observe(s));
  tabs.forEach(a => a.addEventListener('click', e => { const t = document.getElementById(a.dataset.sec); if (!t) return; e.preventDefault();
    t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); history.replaceState(null, '', '#' + a.dataset.sec); }));
  const vv = window.visualViewport, root = document.documentElement;
  const kb = () => root.classList.toggle('kb', !!vv && vv.height < window.innerHeight * .75);
  vv && vv.addEventListener('resize', kb);
  document.addEventListener('focusin', e => { if (e.target.matches('input:not([type=checkbox]):not([type=radio]),textarea,select')) root.classList.add('kb'); });
  document.addEventListener('focusout', () => setTimeout(kb, 150));
})();

// "Book this" / "Order this style": pre-select the choice in the booking form
document.querySelectorAll('.book-this[data-pick]').forEach(a => a.addEventListener('click', () => {
  const v = a.dataset.pick, f = document.querySelector('#quote form'); if (!f) return;
  const sel = [...f.querySelectorAll('select')].find(s => [...s.options].some(o => o.text === v));
  if (sel) sel.value = [...sel.options].find(o => o.text === v).value;
  else { const t = f.querySelector('[name=style],[name=service]'); if (t) t.value = v; }
}));
