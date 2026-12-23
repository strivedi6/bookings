/* Lead Studio – the public landing page. Used by p.html (live pages) and by the app (live preview while editing). */
(function () {
  'use strict';

  var CODES = [['971', '🇦🇪'], ['966', '🇸🇦'], ['974', '🇶🇦'], ['965', '🇰🇼'], ['973', '🇧🇭'], ['968', '🇴🇲'], ['91', '🇮🇳'], ['92', '🇵🇰'],
    ['63', '🇵🇭'], ['20', '🇪🇬'], ['961', '🇱🇧'], ['962', '🇯🇴'], ['44', '🇬🇧'], ['1', '🇺🇸'], ['7', '🇷🇺'], ['49', '🇩🇪'], ['33', '🇫🇷'], ['86', '🇨🇳'], ['', '🌐']];

  var CSS = [
    '.lp{--brand:#002F61;--on-brand:#fff;--ink:#14171F;--muted:#5E6372;--line:#E3E5EA;--field:#F4F5F7;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI",Roboto,Helvetica,Arial,sans-serif;color:var(--ink);background:#fff;-webkit-font-smoothing:antialiased;line-height:1.4}',
    '.lp *,.lp *::before,.lp *::after{box-sizing:border-box}',
    '.lp-wrap{display:flex;flex-direction:column;min-height:100%}',
    '.lp-cover{position:relative;width:100%;aspect-ratio:4/3;max-height:58vh;background:var(--brand) center/cover no-repeat;overflow:visible}',
    '.lp-cover.empty{background-image:linear-gradient(135deg,var(--brand),color-mix(in srgb,var(--brand) 60%,#000))}',
    '.lp-cover::after{content:"";position:absolute;inset:auto 0 0 0;height:45%;background:linear-gradient(transparent,rgba(0,0,0,.28));pointer-events:none}',
    '.lp-logo{position:absolute;right:20px;bottom:-30px;z-index:2;width:72px;height:72px;border-radius:18px;background:#fff;box-shadow:0 6px 20px rgba(0,0,0,.16);display:flex;align-items:center;justify-content:center;padding:10px;overflow:hidden}',
    '.lp-logo img{max-width:100%;max-height:100%;object-fit:contain}',
    '.lp-body{flex:1;padding:44px 20px 28px;display:flex;flex-direction:column;gap:18px;max-width:560px;width:100%;margin:0 auto}',
    '.lp-body.nologo{padding-top:26px}',
    '.lp h1{font-size:28px;line-height:1.15;letter-spacing:-.02em;margin:0;font-weight:750}',
    '.lp-sub{margin:0;color:var(--muted);font-size:16px;line-height:1.5;white-space:pre-line}',
    '.lp-eyebrow{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--brand);background:color-mix(in srgb,var(--brand) 10%,#fff);padding:6px 12px;border-radius:999px;margin-bottom:-6px;animation:lppulse 2s ease-out infinite}',
    '@keyframes lppulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--brand) 45%,transparent);transform:scale(1)}50%{transform:scale(1.04)}70%{box-shadow:0 0 0 10px transparent}100%{box-shadow:0 0 0 0 transparent;transform:scale(1)}}',
    '@media (prefers-reduced-motion:reduce){.lp-eyebrow{animation:none}}',
    '.lp-details{margin:-6px 0 0;font-size:15px;font-weight:650;color:var(--ink);display:flex;align-items:flex-start;gap:8px;white-space:pre-line}',
    '.lp-details svg{flex:none;margin-top:1px;color:var(--brand)}',
    '.lp-book{border:2px solid var(--brand);border-radius:22px;overflow:hidden;background:#fff;box-shadow:0 14px 34px color-mix(in srgb,var(--brand) 18%,transparent)}',
    '.lp-book-h{background:var(--brand);color:var(--on-brand);padding:16px 18px}',
    '.lp-book-h h2{margin:0;font-size:21px;font-weight:800;letter-spacing:-.01em;line-height:1.25;color:inherit}',
    '.lp-book-h p{margin:3px 0 0;font-size:14px;line-height:1.4;opacity:.85}',
    '.lp-book .lp-form{margin:0;padding:18px 16px 20px}',
    '.lp-pk{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}',
    '.lp-pk label{position:relative;display:flex;cursor:pointer}',
    '.lp .lp-pk input{position:absolute;opacity:0;width:1px;height:1px;padding:0;border:0}',
    '.lp-pk label>span{flex:1;border:1.5px solid var(--line);border-radius:16px;padding:13px 11px;display:flex;flex-direction:column;gap:2px;background:#fff;transition:border-color .15s,background .15s,box-shadow .15s}',
    '.lp-pk b{font-size:13px;font-weight:650;color:var(--muted);padding-right:20px;letter-spacing:-.01em}',
    '.lp-pk strong{font-size:23px;letter-spacing:-.02em;color:var(--ink);line-height:1.2}',
    '.lp-pk i{font-style:normal;font-size:14px;color:var(--muted)}',
    '.lp-pk label>span::after{content:"";position:absolute;top:11px;right:9px;width:18px;height:18px;box-sizing:border-box;border-radius:50%;border:1.5px solid #C5C9D3}',
    '.lp-pk input:checked+span{border-color:var(--brand);box-shadow:inset 0 0 0 1.5px var(--brand);background:color-mix(in srgb,var(--brand) 7%,#fff)}',
    '.lp-pk input:checked+span::after{border:5px solid var(--brand);background:#fff}',
    '.lp-pk input:focus-visible+span{outline:2px solid var(--brand);outline-offset:2px}',
    '.lp-offer{display:flex;align-items:flex-start;gap:8px;background:#FFF6E0;color:#6B4A00;border-radius:14px;padding:11px 14px;font-size:14px;font-weight:600;line-height:1.45;white-space:pre-line}',
    '.lp-offer svg{flex:none;margin-top:1px}',
    '.lp-bnote{margin:-4px 0 0;text-align:center;font-size:14px;color:var(--muted);line-height:1.45;white-space:pre-line}',
    '.lp-alt{display:flex;align-items:center;justify-content:center;gap:8px;height:50px;border-radius:16px;border:1.5px solid #BFE6CF;color:#0B7A3E;font-weight:700;font-size:15px;text-decoration:none;background:#F2FBF6}',
    '.lp-alt small{font-weight:500;color:#3C7A57;font-size:14px}',
    '.lp-form{display:flex;flex-direction:column;gap:14px;margin-top:4px}',
    '.lp-f{display:flex;flex-direction:column;gap:6px}',
    '.lp-f>span{font-size:13px;font-weight:600;color:var(--muted)}',
    '.lp input,.lp select{font:inherit;font-size:17px;color:var(--ink);background:var(--field);border:1.5px solid transparent;border-radius:14px;height:54px;padding:0 16px;width:100%;outline:none;-webkit-appearance:none;appearance:none;transition:border-color .15s,background .15s}',
    '.lp input:focus,.lp select:focus{border-color:var(--brand);background:#fff}',
    '.lp .bad input,.lp input.bad{border-color:#C2183B;background:#FFF5F7}',
    '.lp-tel{display:grid;grid-template-columns:112px 1fr;gap:8px}',
    '.lp-tel select{padding:0 10px;font-size:16px;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%235E6372%27 stroke-width=%273%27%3E%3Cpath d=%27m6 9 6 6 6-6%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center}',
    '.lp-pax{display:flex;flex-wrap:wrap;gap:8px}',
    '.lp-pax label{position:relative}',
    '.lp-pax input{position:absolute;opacity:0;width:1px;height:1px}',
    '.lp-pax span{display:inline-flex;align-items:center;min-height:46px;padding:0 18px;border-radius:23px;background:var(--field);border:1.5px solid transparent;font-size:15px;font-weight:600;color:var(--ink);cursor:pointer;transition:all .15s}',
    '.lp-pax input:checked+span{background:var(--brand);color:var(--on-brand)}',
    '.lp-pax input:focus-visible+span{border-color:var(--brand)}',
    '.lp-pax.bad span{border-color:#F1B5C1}',
    '.lp-err{color:#C2183B;font-size:13px;font-weight:600;min-height:0}',
    '.lp-btn{font:inherit;font-size:17px;font-weight:700;height:56px;border:0;border-radius:16px;background:var(--brand);color:var(--on-brand);width:100%;cursor:pointer;margin-top:6px;display:flex;align-items:center;justify-content:center;gap:10px;transition:transform .1s,opacity .2s}',
    '.lp-btn:active{transform:scale(.985)}',
    '.lp-btn[disabled]{opacity:.7}',
    '.lp-spin{width:20px;height:20px;border-radius:50%;border:2.5px solid currentColor;border-right-color:transparent;animation:lpspin .7s linear infinite}',
    '@keyframes lpspin{to{transform:rotate(360deg)}}',
    '.lp-privacy{font-size:12.5px;color:var(--muted);margin:0;line-height:1.5;white-space:pre-line}',
    '.lp-hp{position:absolute!important;left:-9999px!important;width:1px;height:1px;opacity:0}',
    '.lp-done{display:flex;flex-direction:column;align-items:center;text-align:center;gap:14px;padding:12px 0 8px;animation:lpin .4s ease}',
    '.lp-tick{width:72px;height:72px;border-radius:50%;background:var(--brand);color:var(--on-brand);display:flex;align-items:center;justify-content:center}',
    '.lp-done h2{margin:0;font-size:24px;letter-spacing:-.01em}',
    '.lp-done p{margin:0;color:var(--muted);font-size:16px;line-height:1.5;white-space:pre-line;max-width:420px}',
    '.lp-wa{display:inline-flex;align-items:center;gap:8px;height:50px;padding:0 22px;border-radius:25px;background:#E7F7EE;color:#0B7A3E;font-weight:700;text-decoration:none;font-size:16px}',
    '@keyframes lpin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}',
    '.lp-note{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:40px 8px}',
    '.lp-note h2{margin:0;font-size:22px}.lp-note p{margin:0;color:var(--muted)}',
    '.lp-foot{padding:6px 20px 26px;text-align:center;font-size:12px;color:#9A9EAA}',
    '@media (min-width:900px){',
    '  .lp-wrap{flex-direction:row;min-height:100vh}',
    '  .lp-cover{aspect-ratio:auto;max-height:none;width:52%;min-height:100vh;position:sticky;top:0;align-self:flex-start;height:100vh}',
    '  .lp-cover::after{display:none}',
    '  .lp-logo{left:auto;right:-36px;bottom:auto;top:48px;width:84px;height:84px}',
    '  .lp-side{flex:1;display:flex;flex-direction:column;justify-content:center;min-height:100vh}',
    '  .lp-body{padding:64px 56px 32px;max-width:540px}',
    '  .lp h1{font-size:36px}',
    '}',
    '.lp.preview .lp-cover{max-height:none}',
    '.lp.preview.narrow .lp-wrap{flex-direction:column;min-height:0}',
    '.lp.preview.narrow .lp-cover{width:100%;aspect-ratio:4/3;min-height:0;height:auto;position:relative}',
    '.lp.preview.narrow .lp-cover::after{display:block}',
    '.lp.preview.narrow .lp-logo{left:auto;right:20px;top:auto;bottom:-30px;width:72px;height:72px}',
    '.lp.preview.narrow .lp-side{min-height:0}',
    '.lp.preview.narrow .lp-body{padding:44px 20px 28px}',
    '.lp.preview.narrow h1{font-size:28px}'
  ].join('\n');

  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function css() { if (document.getElementById('lp-css')) return; var s = document.createElement('style'); s.id = 'lp-css'; s.textContent = CSS; document.head.appendChild(s); }
  // readable text on the brand colour
  function onColor(hex) {
    var m = String(hex || '').replace('#', ''); if (m.length === 3) m = m.replace(/./g, '$&$&');
    var r = parseInt(m.slice(0, 2), 16), g = parseInt(m.slice(2, 4), 16), b = parseInt(m.slice(4, 6), 16);
    if (isNaN(r)) return '#fff';
    var L = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return (0.2126 * L(r) + 0.7152 * L(g) + 0.0722 * L(b)) > 0.45 ? '#14171F' : '#fff';
  }
  function validColor(c) { return /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(String(c || '')) ? c : '#002F61'; }
  // Drive images: try the direct link, then Drive's thumbnail link
  function imgFallback(url) {
    var m = String(url || '').match(/googleusercontent\.com\/d\/([\w-]+)/);
    return m ? 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w2000' : '';
  }
  var CAL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>';
  var CLOCK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>';
  var TICK = '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var WA = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 10c.5 2 2 3.5 4 4l1.2-1.2 2 1-.6 1.8c-3.5 0-7-3.5-7-7l1.8-.6 1 2z"/></svg>';

  function defaults(p) {
    return {
      headline: p.headline || 'Tell us about your event',
      subtext: p.subtext || '',
      button: p.button || 'Send my enquiry',
      paxLabel: p.paxLabel || 'Number of guests',
      paxOptions: Array.isArray(p.paxOptions) ? p.paxOptions : String(p.paxOptions || '').split(/\s*[,\n]\s*/).filter(String),
      thanksTitle: p.thanksTitle || 'Thank you!',
      thanksText: p.thanksText || 'We’ve received your details and will be in touch shortly.',
      privacy: p.privacy || '',
      packages: pkgList(p.packages),
      emailMode: p.emailMode || (p.emailRequired === false ? 'optional' : 'required')
    };
  }
  // packages come as a list from the server, or as text lines "Name | price | old price" from the editor
  function pkgList(v) {
    if (Array.isArray(v)) return v.filter(function (x) { return x && x.name; });
    return String(v || '').split(/\n/).map(function (line) { var b = line.split('|').map(function (x) { return x.trim(); }); return b[0] ? { name: b[0], price: b[1] || '', was: b[2] || '' } : null; }).filter(Boolean).slice(0, 6);
  }
  function offerHtml(p, d) {
    return p.offerNote ? '<div class="lp-offer">' + CLOCK + '<span>' + h(p.offerNote) + '</span></div>' : '';
  }

  function coverHtml(p) {
    var fb = imgFallback(p.cover);
    return '<div class="lp-cover' + (p.cover ? '' : ' empty') + '" role="img" aria-label="">' +
      (p.cover ? '<img src="' + h(p.cover) + '" alt="" fetchpriority="high" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover" ' +
        (fb ? 'onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + h(fb) + '\'}"' : '') + '>' : '') +
      (p.logo ? '<div class="lp-logo"><img src="' + h(p.logo) + '" alt="" ' + (imgFallback(p.logo) ? 'onerror="if(!this.dataset.f){this.dataset.f=1;this.src=\'' + h(imgFallback(p.logo)) + '\'}"' : '') + '></div>' : '') + '</div>';
  }

  function formHtml(p, d) {
    var one = d.packages.length === 1;
    return '<form class="lp-form" novalidate autocomplete="on">' +
      (d.packages.length ? '<fieldset class="lp-f" style="border:0;padding:0;margin:0;min-width:0">' + (one ? '' : '<legend style="padding:0;margin-bottom:8px;font-size:13px;font-weight:600;color:var(--muted)">Choose your package</legend>') + '<div class="lp-pk">' +
        d.packages.map(function (k) { return '<label><input type="radio" name="package" value="' + h(k.name) + '"' + (one ? ' checked' : '') + '><span><b>' + h(k.name) + '</b>' + (k.price ? '<strong>' + h(k.price) + '</strong>' : '') + (k.was ? '<i>Was <s>' + h(k.was) + '</s></i>' : '') + '</span></label>'; }).join('') + '</div></fieldset>' : '') +
      '<label class="lp-f"><span>Full name</span><input name="name" type="text" autocomplete="name" autocapitalize="words" enterkeyhint="next" placeholder="Your full name" required maxlength="80"></label>' +
      '<label class="lp-f"><span>Mobile number</span><input name="mobile" type="tel" inputmode="tel" autocomplete="tel" enterkeyhint="next" placeholder="050 123 4567" required maxlength="20"></label>' +
      (d.emailMode === 'hidden' ? '' : '<label class="lp-f"><span>Email' + (d.emailMode === 'optional' ? ' (optional)' : '') + '</span><input name="email" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="name@example.com" maxlength="120"' + (d.emailMode === 'optional' ? '' : ' required') + '></label>') +
      (d.paxOptions.length ? '<fieldset class="lp-f" style="border:0;padding:0;margin:0"><legend style="padding:0;margin-bottom:8px;font-size:13px;font-weight:600;color:var(--muted)">' + h(d.paxLabel) + '</legend><div class="lp-pax">' +
        d.paxOptions.map(function (o, i) { return '<label><input type="radio" name="pax" value="' + h(o) + '"' + (i === 0 ? ' required' : '') + '><span>' + h(o) + '</span></label>'; }).join('') + '</div></fieldset>' : '') +
      '<div class="lp-hp" aria-hidden="true"><label>Leave this empty<input name="lp_hp_x" tabindex="-1" autocomplete="one-time-code" data-lpignore="true" data-1p-ignore></label></div>' +
      '<div class="lp-err" role="alert"></div>' +
      '<button class="lp-btn" type="submit">' + h(d.button) + '</button>' +
      (p.buttonNote ? '<p class="lp-bnote">' + h(p.buttonNote) + '</p>' : '') +
      (String(p.whatsapp || '').replace(/\D/g, '') ? '<a class="lp-alt" href="https://wa.me/' + String(p.whatsapp).replace(/\D/g, '') + '" target="_blank" rel="noopener" data-wa="1">' + WA + 'Prefer WhatsApp? <small>Chat with us</small></a>' : '') +
      (d.privacy ? '<p class="lp-privacy">' + h(d.privacy) + '</p>' : '') + '</form>';
  }

  function thanksHtml(p, d) {
    var wa = String(p.whatsapp || '').replace(/\D/g, '');
    return '<div class="lp-done" tabindex="-1"><div class="lp-tick">' + TICK + '</div><h2>' + h(d.thanksTitle) + '</h2><p>' + h(d.thanksText) + '</p>' +
      (wa ? '<a class="lp-wa" href="https://wa.me/' + wa + '" target="_blank" rel="noopener">' + WA + 'Chat with us on WhatsApp</a>' : '') + '</div>';
  }

  // root: element to draw into · p: page settings · opts: { preview, narrow, submit(values) → Promise }
  function render(root, p, opts) {
    css(); opts = opts || {};
    var d = defaults(p), color = validColor(p.color);
    root.innerHTML = '<div class="lp' + (opts.preview ? ' preview' : '') + (opts.narrow ? ' narrow' : '') + '" style="--brand:' + color + ';--on-brand:' + onColor(color) + '">' +
      '<div class="lp-wrap">' + coverHtml(p) + '<div class="lp-side"><main class="lp-body' + (p.logo ? '' : ' nologo') + '">' +
      (opts.closed ? '<div class="lp-note"><h2>' + h(opts.closed.title) + '</h2><p>' + h(opts.closed.text) + '</p></div>' :
        (p.eyebrow ? '<span class="lp-eyebrow">' + h(p.eyebrow) + '</span>' : '') +
        '<h1>' + h(d.headline) + '</h1>' + (p.details ? '<p class="lp-details">' + CAL + '<span>' + h(p.details) + '</span></p>' : '') +
        (d.subtext ? '<p class="lp-sub">' + h(d.subtext) + '</p>' : '') + offerHtml(p, d) + '<div class="lp-slot">' + (opts.thanks ? thanksHtml(p, d) : '<section class="lp-book"><div class="lp-book-h"><h2>Let’s reserve your table</h2><p>Fill in your details below to book.</p></div>' + formHtml(p, d) + '</section>') + '</div>') +
      '</main></div></div></div>';
    var form = root.querySelector('form'); if (!form) return;
    var started = Date.now(), began = false;
    form.addEventListener('focusin', function (e) { if (began || !e.target.name || e.target.name === 'lp_hp_x') return; began = true; if (opts.onStart) opts.onStart(); });
    form.addEventListener('input', function (e) { var f = e.target.closest('.lp-f'); if (f) { f.classList.remove('bad'); e.target.classList.remove('bad'); } var fs = e.target.closest('.lp-pax'); if (fs) fs.classList.remove('bad'); form.querySelector('.lp-err').textContent = ''; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = values(form, p, d), err = form.querySelector('.lp-err');
      if (v.error) { err.textContent = v.error; if (v.field) { var el = form.querySelector('[name="' + v.field + '"]'); if (v.field === 'pax') form.querySelector('.lp-pax').classList.add('bad'); else if (el) { el.classList.add('bad'); el.focus(); } } return; }
      v.t = Date.now() - started;
      var btn = form.querySelector('.lp-btn'); btn.disabled = true; btn.innerHTML = '<span class="lp-spin" aria-hidden="true"></span>Sending…';
      Promise.resolve(opts.submit ? opts.submit(v) : null).then(function () {
        var slot = root.querySelector('.lp-slot'); slot.innerHTML = thanksHtml(p, d);
        var done = slot.querySelector('.lp-done'); if (done) done.focus({ preventScroll: true });
        if (!opts.preview) { var top = root.querySelector('.lp-body'); if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'smooth' }); }
      }).catch(function (x) {
        btn.disabled = false; btn.textContent = d.button;
        err.textContent = (x && x.message) || 'Something went wrong. Please try again.';
      });
    });
  }

  function values(form, p, d) {
    var name = form.name.value.replace(/\s+/g, ' ').trim();
    // one field: UAE numbers can be typed as 050…, 50… or +971…; other countries with + or 00
    var raw = form.mobile.value.trim(), dg = raw.replace(/\D/g, '');
    if (/^\s*(\+|00)/.test(raw)) dg = dg.replace(/^00/, '');
    else if (!(/^971/.test(dg) && dg.length >= 11)) { dg = dg.replace(/^0+/, ''); if (dg.length <= 9) dg = '971' + dg; }
    var email = form.email ? form.email.value.trim() : '';
    var paxEl = form.querySelector('input[name="pax"]:checked'), pkgEl = form.querySelector('input[name="package"]:checked');
    if (name.length < 2) return { error: 'Please enter your full name.', field: 'name' };
    if (dg.length < 8 || dg.length > 15) return { error: 'Please enter a valid mobile number.', field: 'mobile' };
    if ((email || d.emailMode === 'required') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { error: 'Please enter a valid email address.', field: 'email' };
    if (d.paxOptions.length && !paxEl) return { error: 'Please choose the ' + d.paxLabel.toLowerCase() + '.', field: 'pax' };
    return { name: name, mobile: dg, email: email, pax: paxEl ? paxEl.value : '', package: pkgEl ? pkgEl.value : (d.packages.length === 1 ? d.packages[0].name : ''), website: form.lp_hp_x.value };
  }

  // ── live page (p.html) ──
  function boot() {
    var C = window.LEADS_CONFIG || {}, root = document.getElementById('lp');
    var q = location.search.slice(1).split('&'), slug = '', params = {};
    q.forEach(function (kv) { if (!kv) return; var i = kv.indexOf('='); if (i < 0) { if (!slug) slug = decodeURIComponent(kv); else params[decodeURIComponent(kv)] = ''; } else params[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, ' ')); });
    slug = (params.p || slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    var demo = !C.API_URL || 'demo' in params;
    var src = { utm_source: params.utm_source || (params.fbclid ? 'facebook' : (params.gclid ? 'google' : '')), utm_medium: params.utm_medium || '', utm_campaign: params.utm_campaign || '', ref: document.referrer || '' };
    css();
    if (!slug) return note('Page not found', 'Check the link and try again.');
    if (demo && !window.LeadDemo) { var ds = document.createElement('script'); ds.src = 'demo.js'; ds.onload = function () { boot(); }; document.head.appendChild(ds); return; }
    // first time this phone/computer opens this page → counted as one person
    var first = '1'; try { if (localStorage.getItem('lp.seen.' + slug)) first = ''; else localStorage.setItem('lp.seen.' + slug, '1'); } catch (e) { first = ''; }
    var pre = window.__lp && window.__lp.slug === slug ? window.__lp : null, shown = '', counted = false, touched = false;
    root.addEventListener('input', function () { touched = true; }, true);
    // show a version of the page as soon as one arrives; a later, newer one replaces it only if the visitor hasn't started typing
    function take(p, live) {
      if (!p) return;
      if (!live) p.state = stateOf(p);
      var key = JSON.stringify(p);
      try { sessionStorage.setItem('lp.' + slug, key); } catch (e) {}
      if (key === shown || (shown && touched)) return;
      shown = key; show(p); countVisit();
    }
    function countVisit() {
      if (counted || demo) return; counted = true;
      beacon({ action: 'view', slug: slug, u: first });
    }
    function beacon(o) {
      if (demo) return;
      var body = JSON.stringify(o);
      try { if (navigator.sendBeacon && navigator.sendBeacon(C.API_URL, body)) return; } catch (e) {}
      try { fetch(C.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, keepalive: true }); } catch (e) {}
    }
    var cached = null; try { cached = JSON.parse(sessionStorage.getItem('lp.' + slug) || 'null'); } catch (e) {}
    if (cached) take(cached);
    if (demo) {
      window.LeadDemo.call('page', { slug: slug, u: first }).then(function (r) { if (r.missing) return note('Page not found', 'Check the link and try again.'); take(r.page, true); });
    } else {
      var stat = pre ? pre.stat : fetch('pages/' + slug + '.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      var api = (pre && pre.api) || fetch(C.API_URL + '?action=page&nc=1&slug=' + encodeURIComponent(slug)).then(function (r) { return r.json(); });
      stat.then(function (p) { if (p && p.slug) take(p); });
      api.then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || 'Could not load');
        if (r.missing) return shown ? null : note('Page not found', 'This page may have moved. Check the link and try again.');
        take(r.page, true);
      }).catch(function () { setTimeout(function () { if (!shown) note('We couldn’t load this page', 'Check your connection and refresh.'); }, 300); });
    }
    // live / paused / ended worked out here, so the copy on this site stays right as dates pass (Dubai time)
    function stateOf(p) {
      var st = String(p.status || 'Live').toLowerCase();
      if (st === 'paused') return 'paused';
      if (st === 'archived') return 'archived';
      var d = new Date(Date.now() + 4 * 3600000), today = d.toISOString().slice(0, 10);
      if (p.start && p.start > today) return 'upcoming';
      if (p.end && p.end < today) return 'ended';
      return 'live';
    }

    function show(p) {
      document.title = (p.headline || p.name || 'Enquiry');
      var tc = document.querySelector('meta[name="theme-color"]'); if (tc) tc.setAttribute('content', validColor(p.color));
      if (p.state !== 'live') {
        var msg = { paused: ['Back soon', 'This page isn’t taking enquiries right now. Please check back later.'], ended: ['This offer has ended', 'Thank you for your interest. Get in touch with us for our latest offers.'], upcoming: ['Coming soon', 'This offer opens on ' + (p.start || 'a later date') + '.'], archived: ['This offer has ended', 'Thank you for your interest.'] }[p.state] || ['Unavailable', ''];
        return render(root, p, { closed: { title: msg[0], text: msg[1] } });
      }
      track(p);
      render(root, p, {
        onStart: function () { beacon({ action: 'view', kind: 'start', slug: slug }); },
        submit: function (v) {
          var body = { action: 'submit', slug: slug }; Object.keys(v).forEach(function (k) { body[k] = v[k]; }); Object.keys(src).forEach(function (k) { body[k] = src[k]; });
          var req = demo ? window.LeadDemo.call('submit', body) : fetch(C.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
          return req.then(function (r) {
            if (!r || !r.ok) throw new Error((r && r.error) || 'Something went wrong. Please try again.');
            try { if (window.fbq) window.fbq('track', 'Lead'); if (window.gtag) window.gtag('event', 'generate_lead'); } catch (e) {}
          }, function (e) { if (e && e.message && !/fetch|network/i.test(e.message)) throw e; throw new Error('No connection. Check your internet and try again.'); });
        }
      });
    }
    function note(t, x) { render(root, { color: '#002F61' }, { closed: { title: t, text: x } }); }
  }

  // Meta Pixel and Google Analytics, when the page has them
  var tracked = false;
  function track(p) {
    if (tracked) return; tracked = true;
    if (p.pixel) {
      /* eslint-disable */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', p.pixel); window.fbq('track', 'PageView');
    }
    if (p.ga4) {
      var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(p.ga4); document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date()); window.gtag('config', p.ga4);
    }
  }

  window.Landing = { render: render, boot: boot, onColor: onColor };
})();
