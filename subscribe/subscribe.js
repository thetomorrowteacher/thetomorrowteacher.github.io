/* Subscribe page for the Prototype Suite. Plans and checkout come from the ttt-billing edge function
   (PFLX Applications Supabase). While online payments are off, every plan shows a request link instead of a price. */
(function () {
  const API = 'https://hyxiagexyptzvetqjmnj.supabase.co/functions/v1/ttt-billing';
  const HUB = 'https://thetomorrowteacher.github.io/tttps-hub/';
  const MAIL = 'mailto:info@thetomorrowteacher.org?subject=';
  const $ = (s) => document.querySelector(s);
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const st = { period: 'year', tiers: [], live: false, pick: null, paddle: null };

  function money(cents, cur) {
    try { return new Intl.NumberFormat(undefined, { style: 'currency', currency: (cur || 'usd').toUpperCase(), maximumFractionDigits: cents % 100 ? 2 : 0 }).format(cents / 100); }
    catch (e) { return '$' + (cents / 100).toFixed(cents % 100 ? 2 : 0); }
  }
  function priceOf(t) {
    if (t.audience === 'school') return t.price_year_cents ? `<p class="price">${money(t.price_year_cents, t.currency)}<small>per school, per year</small></p>` : '<p class="soon">Quote for your school</p>';
    const c = st.period === 'year' ? t.price_year_cents : t.price_month_cents;
    if (c == null) return '<p class="soon">Pricing coming soon</p>';
    if (c === 0) return '<p class="price">Free</p>';
    return `<p class="price">${money(c, t.currency)}<small>per ${st.period}</small></p>`;
  }
  function ctaOf(t) {
    if (t.audience === 'school') return `<a class="cta ghost" href="${MAIL}${encodeURIComponent('School plan for the Prototype Suite')}">Talk to us</a>`;
    if (t.buy) return `<button class="cta${t.id === 'educator' ? ' warm' : ''}" type="button" data-buy="${esc(t.id)}">Choose ${esc(t.name)}</button>`;
    return `<a class="cta ghost" href="${MAIL}${encodeURIComponent(t.name + ' plan, Prototype Suite access')}">Ask for access</a>`;
  }
  function render() {
    const el = $('#plans');
    $('.period').hidden = !st.live; // prices (and the monthly/yearly switch) appear once payments are live
    if (!st.tiers.length) {
      el.innerHTML = `<div class="cell"><p>Plans open soon. Want early access for yourself or your school?</p><a class="cta warm" href="${MAIL}${encodeURIComponent('Prototype Suite access')}">Ask for access</a></div>`;
      return;
    }
    el.className = 'grid grid--' + Math.min(3, st.tiers.length) + ' plans';
    el.innerHTML = st.tiers.map((t) => `
      <article class="cell plan${t.id === 'educator' ? ' hot' : ''}" aria-labelledby="t-${esc(t.id)}">
        ${t.id === 'educator' ? '<span class="tag">Most teachers start here</span>' : `<span class="tag">${t.audience === 'school' ? 'For schools' : 'For educators'}</span>`}
        <h3 id="t-${esc(t.id)}">${esc(t.name)}</h3>
        <p class="line">${esc(t.tagline)}</p>
        ${priceOf(t)}
        <ul>${(t.points || []).map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        ${ctaOf(t)}
      </article>`).join('');
    el.querySelectorAll('[data-buy]').forEach((b) => b.addEventListener('click', () => openBuy(b.dataset.buy)));
  }

  function openBuy(id) {
    st.pick = st.tiers.find((t) => t.id === id);
    $('#dlg-plan').textContent = st.pick.name + ' · ' + (st.period === 'year' ? 'yearly' : 'monthly');
    $('#buy-err').textContent = '';
    const d = $('#dlg'); if (d.showModal) d.showModal(); else d.setAttribute('open', '');
    $('#buy-email').focus();
  }
  $('#buy-cancel').addEventListener('click', () => $('#dlg').close());
  $('#buy').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = $('#buy-email').value.trim(), go = $('#buy-go');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { $('#buy-err').textContent = 'Enter the email you want to sign in with.'; $('#buy-email').focus(); return; }
    go.disabled = true; go.textContent = 'Opening secure payment…';
    try {
      const r = await fetch(API + '/v1/checkout', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ tier: st.pick.id, period: st.period, email }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.transactionId) throw new Error(j.error || 'Payment could not start. Try again in a moment.');
      await paddleReady();
      $('#dlg').close();
      window.Paddle.Checkout.open({ transactionId: j.transactionId,
        settings: { successUrl: location.origin + location.pathname + '?done=' + encodeURIComponent(j.transactionId), displayMode: 'overlay' } });
      go.disabled = false; go.textContent = 'Continue to payment';
    } catch (err) { $('#buy-err').textContent = err.message; go.disabled = false; go.textContent = 'Continue to payment'; }
  });

  // Paddle.js is loaded only once payments are live (it carries the public client token from /v1/tiers).
  let paddleP = null;
  function paddleReady() {
    if (paddleP) return paddleP;
    paddleP = new Promise((ok, no) => {
      if (!st.paddle || !st.paddle.token) return no(new Error('Online payments open soon. Ask for access and we will set you up.'));
      const sc = document.createElement('script'); sc.src = 'https://cdn.paddle.com/paddle/v2/paddle.js';
      sc.onload = () => {
        try {
          if (st.paddle.env !== 'live') window.Paddle.Environment.set('sandbox');
          window.Paddle.Initialize({ token: st.paddle.token,
            eventCallback: (ev) => { if (ev && ev.name === 'checkout.closed' && !ev.data?.status?.startsWith?.('completed')) $('#status').textContent = 'No charge was made. Pick a plan whenever you are ready.'; } });
          ok();
        } catch (e) { no(new Error('Payment could not start. Try again in a moment.')); }
      };
      sc.onerror = () => { paddleP = null; no(new Error('Payment could not load. Check your connection and try again.')); };
      document.head.appendChild(sc);
    });
    return paddleP;
  }

  document.querySelectorAll('[data-period]').forEach((b) => b.addEventListener('click', () => {
    st.period = b.dataset.period;
    document.querySelectorAll('[data-period]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
    render();
  }));

  async function welcome(sid, tries) {
    const box = document.createElement('div'); box.className = 'welcome'; box.setAttribute('role', 'status');
    $('#main .page-hero').after(box);
    for (let i = 0; i < (tries || 10); i++) {
      try {
        const j = await (await fetch(API + '/v1/welcome?txn=' + encodeURIComponent(sid))).json();
        if (j.pending) { box.innerHTML = '<p>Payment received. Setting up your account…</p>'; await new Promise((r) => setTimeout(r, 2000)); continue; }
        if (j.error) break;
        box.innerHTML = `<p class="eyebrow">Welcome to ${esc(j.tier)}</p>` +
          (j.pin ? `<h2>Your sign-in is ready</h2><p>Sign in with <b>${esc(j.email)}</b> and this PIN. Write it down now: it is shown only once.</p><p class="pin">${esc(j.pin)}</p>`
                 : `<h2>Your plan is active</h2><p>Sign in with <b>${esc(j.email)}</b> and the PIN you already use.</p>`) +
          `<div class="actions"><a class="cta warm" href="${HUB}">Open the suite</a></div>`;
        history.replaceState(null, '', location.pathname);
        return;
      } catch (e) { await new Promise((r) => setTimeout(r, 2000)); }
    }
    box.innerHTML = `<p>Your payment went through, but we couldn't show your sign-in here. Email <a href="${MAIL}${encodeURIComponent('My new Prototype Suite plan')}">info@thetomorrowteacher.org</a> and we'll sort it out today.</p>`;
  }

  const qs = new URLSearchParams(location.search);
  if (/^txn_[a-z0-9]{10,}$/.test(qs.get('done') || '')) welcome(qs.get('done'));
  if (qs.get('cancelled')) $('#status').textContent = 'No charge was made. Pick a plan whenever you are ready.';

  fetch(API + '/v1/tiers').then((r) => r.json()).then((j) => { st.tiers = j.tiers || []; st.live = !!j.live; st.paddle = j.paddle || null; render(); })
    .catch(() => { st.tiers = []; render(); $('#status').textContent = 'Plans could not load just now. Refresh to try again.'; });
})();
