// Instant demo website: a short wizard, then a full demo site built in the visitor's own browser from the
// BuzzByte presets (instant-templates.js). Nothing is uploaded or stored anywhere except this browser (localStorage).
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const KEY = 'bb-instant';
  const TYPES = [['garage', 'Garage / car repair'], ['salon', 'Beauty salon'], ['barber', 'Barber'], ['laundry', 'Laundry'], ['tailor', 'Tailor / abaya'], ['food', 'Restaurant / café'], ['other', 'Other']];
  const HINT = { garage: 'Oil change, Brakes, AC repair', salon: 'Hair, Nails, Facials', barber: 'Haircut, Beard trim, Kids cut', laundry: 'Wash & iron, Dry cleaning, Pickup', tailor: 'Abayas, Alterations, Embroidery', food: 'Breakfast, Lunch, Catering', other: 'Your main services' };
  const escH = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let tplP = null;
  const loadT = () => tplP || (tplP = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'instant-templates.js'; s.onload = () => ok(window.INSTANT_T); s.onerror = no; document.head.appendChild(s); }));
  const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();

  // ---- UI ----
  const ui = document.createElement('div');
  ui.className = 'ix';
  ui.innerHTML = `
  <dialog class="ix-wiz" aria-labelledby="ix-h">
    <form method="dialog" novalidate>
      <button class="ix-x" value="cancel" aria-label="Close">×</button>
      <p class="ix-step" aria-live="polite"></p>
      <h2 id="ix-h">Your free demo site</h2>
      <fieldset data-s="1"><label>Business name<input name="name" required maxlength="60" autocomplete="organization" placeholder="e.g. Al Noor Auto Garage"></label></fieldset>
      <fieldset data-s="2"><legend>What kind of business?</legend><div class="ix-types">${TYPES.map(([v, l]) => `<label><input type="radio" name="type" value="${v}" required><span>${l}</span></label>`).join('')}</div></fieldset>
      <fieldset data-s="3"><label>City and country<input name="city" required maxlength="60" placeholder="e.g. Sharjah, UAE"></label>
        <label>WhatsApp number, with country code<input name="phone" required type="tel" inputmode="tel" maxlength="20" placeholder="e.g. +971 50 123 4567"></label></fieldset>
      <fieldset data-s="4"><legend>Your main services (3 to 5)</legend>${[1, 2, 3, 4, 5].map(i => `<input name="s${i}" maxlength="40" ${i <= 3 ? 'required' : ''} aria-label="Service ${i}${i > 3 ? ' (optional)' : ''}" placeholder="Service ${i}${i > 3 ? ' (optional)' : ''}">`).join('')}<p class="ix-hint"></p></fieldset>
      <fieldset data-s="5"><legend>Make it yours (optional)</legend>
        <label class="ix-row">Brand colour<input type="color" name="color" value="#ff7a1a"><button type="button" class="ix-reset">Use the default</button></label>
        <label>Logo or photo<input type="file" name="logo" accept="image/*"></label>
        <p class="ix-note">Your answers and logo stay in this browser. Nothing is sent to us.</p></fieldset>
      <p class="ix-err" role="alert"></p>
      <div class="ix-nav"><button type="button" class="btn ghost ix-back">Back</button><button type="button" class="btn ix-next">Next</button></div>
    </form>
  </dialog>
  <div class="ix-view" hidden>
    <div class="ix-bar"><span><b>Your demo is ready.</b> Want this live?</span>
      <a class="btn" href="https://www.instagram.com/buzz_byte/" target="_blank" rel="noopener">Message us on Instagram</a>
      <button type="button" class="btn ghost ix-edit">Edit</button><button type="button" class="ix-close" aria-label="Close demo">×</button></div>
    <iframe title="Your demo website"></iframe>
  </div>`;
  document.body.appendChild(ui);
  const wiz = $('.ix-wiz', ui), form = $('form', wiz), view = $('.ix-view', ui), frame = $('iframe', view);
  let step = 1, color = saved.colorSet ? saved.color : '', logo = '';
  for (const [k, v] of Object.entries(saved)) { const el = form.elements[k]; if (!el || el.type === 'file') continue; if (el instanceof RadioNodeList || el.type === 'radio') form.querySelectorAll(`[name="${k}"]`).forEach(r => r.checked = r.value === v); else el.value = v; }
  form.elements.color.addEventListener('input', () => { color = form.elements.color.value; });
  $('.ix-reset', form).addEventListener('click', () => { color = ''; form.elements.color.value = '#ff7a1a'; });
  form.elements.logo.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => shrink(r.result).then(d => { logo = d; }); r.readAsDataURL(f); });
  const shrink = src => new Promise(ok => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'), s = Math.min(1, 240 / Math.max(i.width, i.height)); c.width = i.width * s; c.height = i.height * s; c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/png')); }; i.onerror = () => ok(''); i.src = src; });

  const show = n => {
    step = n; form.querySelectorAll('fieldset').forEach(f => f.hidden = +f.dataset.s !== n);
    $('.ix-step', form).textContent = `Step ${n} of 5`; $('.ix-err', form).textContent = '';
    $('.ix-back', form).style.visibility = n > 1 ? 'visible' : 'hidden';
    $('.ix-next', form).textContent = n === 5 ? 'Build my site' : 'Next';
    if (n === 4) $('.ix-hint', form).textContent = 'For example: ' + (HINT[val('type')] || HINT.other);
    const f = form.querySelector(`fieldset[data-s="${n}"] input`); if (f) setTimeout(() => f.focus(), 30);
  };
  const val = k => { const el = form.elements[k]; return el ? String(el.value || '').trim() : ''; };
  const valid = () => {
    const fs = form.querySelector(`fieldset[data-s="${step}"]`), bad = [...fs.querySelectorAll('input[required]')].find(i => i.type === 'radio' ? !form.elements[i.name].value : !i.value.trim());
    if (bad) { $('.ix-err', form).textContent = 'Please fill this in.'; (bad.type === 'radio' ? bad : bad).focus(); return false; }
    if (step === 3 && val('phone').replace(/\D/g, '').length < 8) { $('.ix-err', form).textContent = 'Please add the full number with the country code.'; return false; }
    return true;
  };
  $('.ix-next', form).addEventListener('click', () => { if (!valid()) return; if (step < 5) show(step + 1); else build(); });
  $('.ix-back', form).addEventListener('click', () => show(Math.max(1, step - 1)));
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'file') { e.preventDefault(); $('.ix-next', form).click(); } });
  const open = () => { loadT(); show(1); wiz.showModal(); };
  document.querySelectorAll('[data-instant]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); open(); }));
  $('.ix-edit', view).addEventListener('click', () => { close(); open(); });
  $('.ix-close', view).addEventListener('click', () => close());
  let url = '';
  const close = () => { view.hidden = true; document.documentElement.classList.remove('ix-on'); if (url) URL.revokeObjectURL(url); url = ''; frame.removeAttribute('src'); };

  // ---- fill the template ----
  const ink = hex => { const n = parseInt(hex.slice(1), 16), l = (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255; return l > 0.6 ? '#111111' : '#ffffff'; };
  async function build() {
    const btn = $('.ix-next', form); btn.disabled = true; btn.textContent = 'Building…';
    let T; try { T = await loadT(); } catch (e) { $('.ix-err', form).textContent = 'Could not load the builder. Please check your connection and try again.'; btn.disabled = false; btn.textContent = 'Build my site'; return; }
    const a = { name: val('name'), type: val('type') || 'other', city: val('city'), phone: val('phone') };
    const svc = [1, 2, 3, 4, 5].map(i => val('s' + i)).filter(Boolean);
    try { localStorage.setItem(KEY, JSON.stringify({ ...a, ...Object.fromEntries([1, 2, 3, 4, 5].map(i => ['s' + i, val('s' + i)])), color: color || '', colorSet: !!color })); } catch (e) { /* private mode */ }
    const digits = a.phone.replace(/\D/g, '').replace(/^00/, '');
    const mk = a.name.split(/\s+/).filter(w => /\w/.test(w)).slice(0, 2).map(w => w[0]).join('').toUpperCase() || 'B';
    const tok = { NAME: a.name, CITY: a.city, PHONE: a.phone, MK: mk };
    svc.forEach((s, i) => tok['S' + (i + 1)] = s);
    let html = T[a.type] || T.other;
    html = html.split('<span class="av">⟦</span>').join(`<span class="av">${escH(mk[0])}</span>`);
    // drop unused services before filling: their marquee spans and select options
    for (let i = svc.length + 1; i <= 5; i++) html = html.split(`<span>⟦S${i}⟧</span>`).join('').split(`<option>⟦S${i}⟧</option>`).join('');
    for (const [k, v] of Object.entries(tok)) html = html.split(`⟦${k}⟧`).join(escH(v)).split(encodeURIComponent(`⟦${k}⟧`)).join(encodeURIComponent(v));
    html = html.split('999000111222').join(digits);
    const doc = new DOMParser().parseFromString(html, 'text/html');
    // remove leftover unused service cards, the empty review count and the research link
    doc.querySelectorAll('#services li, #services article, .p-card, .p-svclist li').forEach(el => { if (/⟦S\d⟧/.test(el.textContent)) el.remove(); });
    doc.querySelectorAll('.p-marq-t span').forEach(el => { if (/⟦S\d⟧/.test(el.textContent)) { if (el.nextElementSibling && el.nextElementSibling.tagName === 'I') el.nextElementSibling.remove(); el.remove(); } });
    doc.querySelectorAll('.p-card').forEach(c => { const ph = c.querySelector('.p-card-ph'), h = c.querySelector('h3'); if (ph && h) ph.textContent = h.textContent.split(/\s+/).map(w => w[0] || '').join('').slice(0, 2).toUpperCase(); });
    doc.querySelectorAll('[data-roll]').forEach(el => { el.dataset.roll = el.dataset.roll.split('|').filter(x => x && !/⟦/.test(x)).join('|'); });
    const hn = doc.querySelector('.p-hs-n'); if (hn) hn.innerHTML = `<b>01</b> / ${String(svc.length).padStart(2, '0')}`;
    doc.querySelectorAll('li, span').forEach(el => { if (/^\s*0 reviews on Google\s*$/.test(el.textContent)) (el.closest('li') || el).remove(); });
    doc.querySelectorAll('.rating').forEach(el => { if (/null|^\s*0\b/.test(el.textContent)) el.remove(); });
    doc.querySelectorAll('.demo-bar a').forEach(el => el.remove());
    doc.querySelectorAll('script[type="application/ld+json"]').forEach(el => el.remove());
    const db = doc.querySelector('.demo-bar'); if (db) db.textContent = `Instant demo by BuzzByte for ${a.name}. Not a live website yet.`;
    if (color) doc.documentElement.dataset.accent = color;
    if (color) { const st = doc.createElement('style'); st.textContent = `:root{--accent:${color};--accent-ink:${ink(color)}}`; doc.head.appendChild(st); }
    if (logo) doc.querySelectorAll('svg.mark').forEach(m => { const im = doc.createElement('img'); im.className = 'mark'; im.src = logo; im.alt = ''; im.width = 34; im.height = 34; im.style.objectFit = 'contain'; im.style.borderRadius = '8px'; m.replaceWith(im); });
    // absolute asset links: the demo runs from a blob URL
    const abs = v => (/^(#|[a-z]+:|\/\/)/i.test(v) ? v : new URL(v, location.href).href);
    doc.querySelectorAll('[src], link[href], [srcset]').forEach(el => { for (const at of ['src', 'href', 'srcset']) { const v = el.getAttribute(at); if (v && !(at === 'href' && el.tagName !== 'LINK')) el.setAttribute(at, at === 'srcset' ? v.split(',').map(x => { const [u, ...r] = x.trim().split(/\s+/); return [abs(u), ...r].join(' '); }).join(', ') : abs(v)); } });
    doc.title = `${a.name} · instant demo`;
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(new Blob(['<!DOCTYPE html>\n' + doc.documentElement.outerHTML], { type: 'text/html' }));
    frame.src = url; wiz.close(); view.hidden = false; document.documentElement.classList.add('ix-on');
    btn.disabled = false; btn.textContent = 'Build my site';
  }
})();
