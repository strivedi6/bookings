/* Lead Studio – the team app: landing pages and the leads they bring in. Talks to the Apps Script web app set in config.js. */
(function () {
  'use strict';

  var C = window.LEADS_CONFIG || {};
  var DEMO = !C.API_URL || /[?&]demo\b/.test(location.search);
  var APP_NAME = C.APP_NAME || 'Lead Studio';
  var APP = document.getElementById('app');
  var BASE = location.pathname.replace(/[^/]*$/, '');
  var CLOSED_DEFAULT = ['Dined', 'Cancelled', 'No Show', 'Not Interested', 'Duplicate'];
  // F&B bookings: a lead is won once the booking is confirmed (and stays won after they dine)
  function isWon(st) { return st === 'Booking Confirmed' || st === 'Dined' || st === 'Confirmed'; }
  function isLost(st) { return /^(Cancelled|No Show|Not Interested|Lost|Not Potential)/.test(String(st || '')); }

  // ───────── small helpers ─────────
  function ls(k, v) {
    try {
      if (arguments.length === 1) { var r = localStorage.getItem('lstudio.' + k); return r == null ? null : JSON.parse(r); }
      if (v === null) localStorage.removeItem('lstudio.' + k); else localStorage.setItem('lstudio.' + k, JSON.stringify(v));
    } catch (e) { return null; }
  }
  function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey() { return dayKey(new Date()); }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function fromKey(k) { var p = String(k || '').split('-'); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function shortDate(k) { var d = fromKey(k); return d ? d.getDate() + ' ' + MON[d.getMonth()] : '—'; }
  function longDate(k) { var d = fromKey(k); return d ? d.getDate() + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear() : '—'; }
  function timeStr(d) { var hh = d.getHours(), m = d.getMinutes(); return (hh % 12 || 12) + (m ? ':' + pad(m) : '') + ' ' + (hh < 12 ? 'AM' : 'PM'); }
  function fuLabel(iso) {
    if (!iso) return '';
    var d = new Date(iso), k = dayKey(d), t = todayKey(), tm = dayKey(new Date(Date.now() + 864e5));
    if (d < new Date()) return 'Overdue · ' + (k === t ? 'today ' + timeStr(d) : DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]);
    if (k === t) return 'Today ' + timeStr(d);
    if (k === tm) return 'Tomorrow ' + timeStr(d);
    return DOW[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()] + ' · ' + timeStr(d);
  }
  function toLocalInput(iso) { if (!iso) return ''; var d = new Date(iso); return dayKey(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function initials(n) { var p = String(n || '?').trim().split(/\s+/); return (p[0][0] + (p[1] ? p[1][0] : (p[0][1] || ''))).toUpperCase(); }
  function digits(p) {
    var d = String(p || '').replace(/\D/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    if (d.length === 9 && d[0] === '5') d = '971' + d;
    if (d.length === 10 && d[0] === '0') d = '971' + d.slice(1);
    return d;
  }
  function prettyPhone(p) {
    var d = digits(p); if (!d) return String(p || '');
    if (d.indexOf('971') === 0 && d.length === 12) return '+971 ' + d.slice(3, 5) + ' ' + d.slice(5, 8) + ' ' + d.slice(8);
    return '+' + d;
  }
  function validEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim()); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }

  var I = {
    phone: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    wa: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 10c.5 2 2 3.5 4 4l1.2-1.2 2 1-.6 1.8c-3.5 0-7-3.5-7-7l1.8-.6 1 2z"/></svg>',
    mail: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/></svg>',
    leads: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/></svg>',
    cal: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    camp: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11v2a1 1 0 0 0 1 1h3l6 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17 9a4 4 0 0 1 0 6M19.5 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    dash: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M3 3v18h18"/><path d="M7 15v3M12 10v8M17 6v12"/></svg>',
    user: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>',
    access: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2"/><path d="m16 11 2 2 4-4"/></svg>',
    bell: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>',
    clock: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B5E73" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    down: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    ret: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 21v-5h5"/></svg>',
    moon: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z"/><path d="M19 3v4M17 5h4"/></svg>',
    sun: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    page: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M8 14h8M8 17.5h5"/></svg>',
    link: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>',
    qr: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v.01M14 21h3M21 17v4h-1"/></svg>',
    share: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>',
    open: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3h7v7M21 3l-9 9"/><path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/></svg>',
    image: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/></svg>',
    chev: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5B5E73" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>'
  };

  function statusClass(s) {
    s = String(s || '');
    if (/^New/.test(s)) return 's-new';
    if (/Contacted|Awaiting/.test(s)) return 's-contact';
    if (/No Answer|Follow/.test(s)) return 's-fu';
    if (/Qualified|Proposal|Negotiation|Tentative|Site Visit/.test(s)) return 's-prop';
    if (isWon(s)) return 's-won';
    return 's-lost';
  }

  // ───────── state ─────────
  var S = {
    token: ls('token'), data: null, view: 'leads', page: '', filter: 'all', q: '', person: null, statusF: '',
    touched: {}, dirty: false,
    selId: null, edit: null, sheet: null, dashScope: null, dashPage: '',
    login: { names: null, name: ls('lastName') || '', pin: '', stage: 'enter', first: '', msg: '', err: false, busy: false },
    prevSeen: ls('seen') || 0, saving: false, ahIdx: -1
  };
  var deferredInstall = null;

  // ───────── API ─────────
  function api(action, body) {
    body = body || {}; body.action = action; if (S.token) body.token = S.token;
    var p = DEMO ? Demo.call(action, body) : fetch(C.API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
    return p.then(function (res) {
      if (!res || !res.ok) {
        var msg = (res && res.error) || 'Something went wrong';
        if (msg === 'SIGNED_OUT') { signOut(true); msg = 'Please sign in again'; }
        throw new Error(msg);
      }
      return res;
    }, function (err) { if (err && err.message) throw err; throw new Error('No connection. Check your internet and try again.'); });
  }

  // ───────── derived data ─────────
  function D() { return S.data; }
  function isAdmin() { return D() && D().me.role === 'Admin'; }
  function closedList() { return (D() && D().closed) || CLOSED_DEFAULT; }
  function isClosed(l) { return closedList().indexOf(l.status) >= 0; }
  function pagesAll() { return (D() && D().pages) || []; }
  function pageBy(slug) { return pagesAll().filter(function (p) { return p.slug === slug; })[0]; }
  function pageName(slug) { var p = pageBy(slug); return p ? p.name : (slug || ''); }
  function pageUrl(slug) { return location.origin + BASE + 'p.html?' + slug; }
  function leadsOf(slug) { return slug ? D().leads.filter(function (l) { return l.page === slug; }) : D().leads; }
  function srcLabel(l) {
    var s = String(l.source || '').toLowerCase();
    var map = { ig: 'Instagram', instagram: 'Instagram', fb: 'Facebook', facebook: 'Facebook', google: 'Google', whatsapp: 'WhatsApp', email: 'Email', linkedin: 'LinkedIn', tiktok: 'TikTok', qr: 'QR code' };
    if (map[s]) return map[s];
    if (s) return s.charAt(0).toUpperCase() + s.slice(1);
    if (/instagram/i.test(l.referrer)) return 'Instagram';
    if (/facebook|fb\./i.test(l.referrer)) return 'Facebook';
    if (/google/i.test(l.referrer)) return 'Google';
    return l.referrer ? 'Website' : 'Direct';
  }
  function personOf() { return S.person == null ? '' : S.person; }   // everyone starts on All team, so unassigned leads show
  function personLabel(p) {
    p = p == null ? personOf() : p;
    return p === 'me' ? 'My leads' : (p === '' ? 'All team' : (p === '__none' ? 'Unassigned' : p));
  }
  function scopedLeads() {
    var me = D().me.name, p = personOf();
    return leadsOf(S.page).filter(function (l) {
      // duplicates and spam-check entries only show when that status is picked in the filter
      if ((l.status === 'Duplicate' || l.status === 'Spam') && S.statusF !== l.status) return false;
      if (p === 'me') return l.assigned === me;
      if (p === '__none') return !l.assigned;
      if (p) return l.assigned === p;
      return true;
    });
  }
  function fuState(l) {
    if (!l.followUp || isClosed(l)) return '';
    var d = new Date(l.followUp);
    if (d < new Date()) return 'over';
    if (dayKey(d) === todayKey()) return 'today';
    return 'later';
  }
  function isNewSince(l) { return l.addedAt && S.prevSeen && new Date(l.addedAt).getTime() > S.prevSeen; }
  function counts(list) {
    var c = { open: 0, newl: 0, today: 0, over: 0, fu: 0, ret: 0, closed: 0, fresh: 0, all: list.length };
    list.forEach(function (l) {
      var cl = isClosed(l), f = fuState(l);
      if (cl) c.closed++; else c.open++;
      if (!cl && /^New/.test(l.status)) c.newl++;
      if (f === 'today') c.today++;
      if (f === 'over') c.over++;
      if (f) c.fu++;
      if (l.returning) c.ret++;
      if (isNewSince(l)) c.fresh++;
    });
    return c;
  }
  function applyFilter(list) {
    var q = S.q.trim().toLowerCase(), qd = q.replace(/\D/g, '');
    var out = list.filter(function (l) {
      var f = fuState(l), cl = isClosed(l);
      if (S.statusF && l.status !== S.statusF) return false;
      switch (S.filter) {
        case 'open': if (cl) return false; break;
        case 'new': if (cl || !/^New/.test(l.status)) return false; break;
        case 'today': if (f !== 'today') return false; break;
        case 'over': if (f !== 'over') return false; break;
        case 'fu': if (!f) return false; break;
        case 'ret': if (!l.returning) return false; break;
        case 'fresh': if (!isNewSince(l)) return false; break;
        case 'closed': if (!cl) return false; break;
      }
      if (q) {
        var hay = (l.name + ' ' + l.email + ' ' + pageName(l.page) + ' ' + l.assigned + ' ' + l.source).toLowerCase();
        if (hay.indexOf(q) < 0 && !(qd.length >= 3 && digits(l.mobile).indexOf(qd) >= 0)) return false;
      }
      return true;
    });
    var rank = { over: 0, today: 1, later: 2, '': 3 };
    out.sort(function (a, b) {
      var fa = fuState(a), fb = fuState(b);
      if (rank[fa] !== rank[fb]) return rank[fa] - rank[fb];
      if (fa && fb) return new Date(a.followUp) - new Date(b.followUp);
      if ((b.date || '') !== (a.date || '')) return (b.date || '').localeCompare(a.date || '');
      return a.name.localeCompare(b.name);
    });
    return out;
  }
  function findLead(id) {
    return D().leads.filter(function (x) { return x.id === id; })[0] || null;
  }
  function tint(l) { return isWon(l.status) ? ' won' : (isLost(l.status) ? ' lost' : ''); }

  // people: photo (from the Users tab "Photo" column) or coloured initials
  var AVC = ['#002F61', '#06937E', '#686B8C', '#007293', '#9B2242', '#00614F', '#8A6D3B', '#4A5463'];
  function avColor(n) { var x = 0; for (var i = 0; i < n.length; i++) x = (x * 31 + n.charCodeAt(i)) % 9973; return AVC[x % AVC.length]; }
  function userBy(n) { return ((D() && D().users) || []).filter(function (u) { return u.name === n; })[0]; }
  function photoUrl(u) {
    var p = u && u.photo; if (!p) return '';
    if (/^data:image\//.test(p)) return p;
    var m = p.match(/(?:\/d\/|[?&]id=)([\w-]{20,})/);
    if (m && /google\.com/.test(p)) return 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w200';
    return /^https?:\/\//.test(p) ? p : '';
  }
  function av(name, size) {
    var st = size ? ';width:' + size + 'px;height:' + size + 'px;font-size:' + Math.round(size * 0.36) + 'px' : '';
    if (!name) return '<span class="av none" title="Unassigned" style="' + st.slice(1) + '">–</span>';
    var src = photoUrl(userBy(name));
    return '<span class="av" title="' + h(name) + '" style="background:' + avColor(name) + st + '">' + h(initials(name)) +
      (src ? '<img src="' + h(src) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : '') + '</span>';
  }

  // ───────── rendering ─────────
  function render() {
    if (!S.token || !D()) return renderLogin();
    var html = '<div class="shell">' + sidebar() + '<div class="main">' + (DEMO ? '<div class="demo-flag">Demo mode – sample data. Add your Apps Script URL in config.js to go live.</div>' : '') + viewHtml() + '</div></div>' + bottomNav();
    if (S.sheet && !isDesktop()) html += sheetHtml();
    else if (S.sheet && S.sheet.type !== 'lead') html += sheetHtml();
    APP.innerHTML = html;
    if (S.sheet) S.sheet.fresh = false;
    if (S.sheet && S.sheet.type === 'pageEdit') updatePreview(true);
    var tb = document.querySelector('.tools-bar');
    if (tb) document.documentElement.style.setProperty('--tools-h', tb.offsetHeight + 'px');   // slide up only when it first opens
  }
  function isDesktop() { return window.matchMedia('(min-width: 1024px)').matches; }

  function navItems() {
    var c = counts(myOwnLeads());
    return [
      { v: 'leads', label: 'Leads', icon: I.leads, count: c.open },
      { v: 'reminders', label: 'Reminders', icon: I.cal, badge: c.over },
      { v: 'pages', label: 'Pages', icon: I.page },
      { v: 'dashboard', label: 'Dashboard', icon: I.dash },
      { v: 'profile', label: 'Profile', icon: I.user }
    ];
  }
  function myOwnLeads() {
    var me = D().me.name;
    return D().leads.filter(function (l) { return isAdmin() ? true : l.assigned === me; });
  }
  function sidebar() {
    var items = navItems();
    if (isAdmin()) items.splice(3, 0, { v: 'access', label: 'Team & access', icon: I.access });
    return '<aside class="side desk-only"><div class="side-brand"><div class="logo-tile"><img src="icons/logo.png" alt=""></div><div><b>' + h(APP_NAME) + '</b><span>' + h(C.SUBTITLE || 'DXBAI') + '</span></div></div>' +
      '<nav aria-label="Main">' + items.map(function (it) {
        return '<button data-act="nav" data-v="' + it.v + '" class="' + (S.view === it.v ? 'on' : '') + '"' + (S.view === it.v ? ' aria-current="page"' : '') + '>' + it.icon + h(it.label) +
          (it.badge ? '<span class="badge">' + it.badge + '</span>' : (it.count ? '<span class="count">' + it.count + '</span>' : '')) + '</button>';
      }).join('') + '</nav>' +
      '<div class="side-user">' + av(D().me.name, 40) + '<div><strong>' + h(D().me.name) + '</strong><div style="opacity:.75">' + (isAdmin() ? 'Admin' : h(D().me.team || 'Team')) + '</div></div></div></aside>';
  }
  function bottomNav() {
    return '<nav class="bnav mob-only" aria-label="Main">' + navItems().map(function (it) {
      return '<button data-act="nav" data-v="' + it.v + '" class="' + (S.view === it.v ? 'on' : '') + '"' + (S.view === it.v ? ' aria-current="page"' : '') + '>' + it.icon + h(it.label) + (it.badge ? '<span class="badge">' + it.badge + '</span>' : '') + '</button>';
    }).join('') + '</nav>';
  }
  function viewHtml() {
    switch (S.view) {
      case 'reminders': return remindersView();
      case 'pages': return pagesView();
      case 'access': return accessView();
      case 'dashboard': return dashboardView();
      case 'profile': return profileView();
      default: return leadsView();
    }
  }

  function stateTag(p) {
    var m = { live: ['LIVE', 'live'], paused: ['PAUSED', 'soon'], upcoming: ['STARTS ' + shortDate(p.start).toUpperCase(), 'soon'], ended: ['ENDED', 'exp'], archived: ['ARCHIVED', 'exp'] }[p.state] || ['', ''];
    return '<span class="tag ' + m[1] + '">' + h(m[0]) + '</span>';
  }
  function pageSelect(sel, act, cls) {
    var opts = [['', 'All landing pages']].concat(pagesAll().map(function (p) { return [p.slug, p.name + (p.state === 'live' ? '' : ' · ' + p.state)]; }));
    return '<select' + (cls ? ' class="' + cls + '"' : '') + ' aria-label="Landing page" data-change="' + act + '"' + (cls && sel ? ' style="background-color:var(--blue);color:#fff"' : '') + '>' + opts.map(function (o) {
      return '<option value="' + h(o[0]) + '"' + (o[0] === (sel || '') ? ' selected' : '') + '>' + h(o[1]) + '</option>';
    }).join('') + '</select>';
  }

  function greeting() { var hr = new Date().getHours(); return hr < 12 ? 'Good morning' : (hr < 17 ? 'Good afternoon' : 'Good evening'); }

  // ── Leads view ──
  function statHero(c) {
    var p = personOf();
    var label = p === 'me' ? 'Your day' : (p === '' ? 'Team today' : (p === '__none' ? 'Unassigned' : p.split(' ')[0] + '’s day'));
    return '<section class="stat-hero" id="stat-hero"><span class="lbl">' + h(label) + '</span><div class="stats">' +
      statBtn('new', c.newl, 'New leads') + statBtn('today', c.today, 'Due today') + statBtn('over', c.over, 'Overdue', true) + '</div></section>';
  }
  function leadsView() {
    var all = scopedLeads(), c = counts(all), list = applyFilter(all);
    var first = D().me.name.split(' ')[0];
    var top = '<header class="lt"><div class="lt-row"><div style="display:flex;flex-direction:column;gap:2px;min-width:0">' +
      '<span class="eyebrow">' + h(C.SUBTITLE || '') + '</span><h1>' + greeting() + ', ' + h(first) + '</h1></div>' + pushBell() + '</div>' +
      '<label class="camp-pick">' + (personOf() && personOf() !== '__none' ? av(personOf() === 'me' ? D().me.name : personOf(), 22) : '<span class="live-dot"></span>') +
      '<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + h(personLabel()) + '</span>' + I.down + personSelect() + '</label></header>' +
      statHero(c);
    var banner = '';
    if (S.page) {
      banner = '<div class="past-banner"><span>Showing only <b>' + h(pageName(S.page)) + '</b></span><button data-act="backLive">All pages</button></div>';
    }
    var pb = pushBanner() + banner;
    var tools = (pb ? '<div class="page" style="padding-bottom:0">' + pb + '</div>' : '') +
      '<div class="tools-bar"><label class="search">' + I.search + '<input type="search" data-input="q" value="' + h(S.q) + '" placeholder="Search name, phone or email" aria-label="Search leads"></label>' +
      '<div class="chips">' + chip('all', 'All · ' + c.all) + statusSelect() + (pagesAll().length > 1 ? pageSelect(S.page, 'pageF', 'sel-inline') : '') + '</div></div>';
    var body;
    if (!pagesAll().length) body = '<div class="page"><div class="empty"><strong>No landing pages yet</strong>' + (isAdmin() ? 'Create your first page in the Pages tab. Its leads will appear here.' : 'Your admin will give you access to a landing page.') + '</div></div>';
    else if (isDesktop()) {
      var sel = S.selId ? findLead(S.selId) : null;
      body = '<div class="page"><div class="desk-split"><div class="list-col">' + (list.length ? leadTable(list) : emptyLeads()) + '</div>' +
        '<aside class="detail-col" aria-label="Selected lead">' + (sel ? detailInner(sel) : '<div class="empty"><strong>Pick a lead</strong>Its details, call buttons and follow-up reminder open here.</div>') + '</aside></div></div>';
    } else {
      body = '<div class="page">' + (list.length ? list.slice(0, 200).map(leadCard).join('') + (list.length > 200 ? '<p class="hint" style="text-align:center">Showing 200 of ' + list.length + '. Search to find others.</p>' : '') : emptyLeads()) + '</div>';
    }
    return top + tools + body;
  }
  function statBtn(f, n, label, warn) {
    return '<button class="stat' + (warn ? ' warn' : '') + (S.filter === f ? ' sel' : '') + '" data-act="filter" data-v="' + f + '"><b>' + n + '</b><span>' + label + '</span></button>';
  }
  function chip(f, label, red) { return '<button class="chip' + (red ? ' red' : '') + (S.filter === f ? ' on' : '') + '" data-act="filter" data-v="' + f + '"' + (S.filter === f ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + h(label) + '</button>'; }
  function teamNames() {
    var me = D().me.name, names = {}, visible = pagesAll().map(function (p) { return p.slug; });
    D().users.forEach(function (u) {
      if (!u.active || u.role === 'Admin' || u.name === me) return;
      if ((u.pages || []).some(function (c) { return visible.indexOf(c) >= 0; })) names[u.name] = 1;
    });
    leadsOf(S.page).forEach(function (l) { if (l.assigned && l.assigned !== me) names[l.assigned] = 1; });
    return Object.keys(names).sort();
  }
  function personSelect() {
    var opts = (isAdmin() ? [['', 'All team']] : [['me', 'My leads'], ['', 'All team']]).concat(teamNames().map(function (n) { return [n, n]; })).concat([['__none', 'Unassigned']]);
    var cur = personOf();
    return '<select aria-label="Whose leads" data-change="person">' + opts.map(function (o) { return '<option value="' + h(o[0]) + '"' + (cur === o[0] ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select>';
  }
  function statusSelect() {
    var st = (D().statuses || []).filter(function (x) { return x !== 'Duplicate'; });
    return '<select class="sel-inline" aria-label="Filter by status" data-change="statusF"' + (S.statusF ? ' style="background-color:var(--blue);color:#fff"' : '') + '><option value="">All statuses</option>' +
      st.map(function (x) { return '<option' + (S.statusF === x ? ' selected' : '') + '>' + h(x) + '</option>'; }).join('') + '</select>';
  }
  function emptyLeads() {
    var msg = S.q ? 'No lead matches “' + h(S.q) + '”.' : (S.statusF ? 'No leads marked ' + h(S.statusF) + ' here.' : ({ over: 'Nothing overdue. Nice work.', today: 'No follow-ups due today.', new: 'No new leads waiting.', fresh: 'No new leads since your last visit.', ret: 'No returning leads here.', closed: 'No closed leads yet.' }[S.filter] || (personOf() === 'me' ? 'No open leads assigned to you. Switch to All team to see everyone’s.' : 'No open leads here.')));
    return '<div class="empty"><strong>All clear</strong>' + msg + '</div>';
  }
  function dueLine(l) {
    var f = fuState(l);
    if (f) return '<div class="due ' + f + '">' + I.clock + '<span>' + h(fuLabel(l.followUp)) + '</span></div>';
    return '<div class="due later">Received ' + h(shortDate(l.date)) + ' · ' + h(srcLabel(l)) + '</div>';
  }
  function metaLine(l) {
    return [pagesAll().length > 1 ? pageName(l.page) : '', l.pax ? paxShow(l.pax) + ' guests' : '', l.package || ''].filter(Boolean).map(h).join(' · ');
  }
  function contactLinks(l, small) {
    var d = digits(l.mobile);
    if (!d) return '';
    if (small) return '<a class="sq btn-blue" href="tel:+' + d + '" aria-label="Call ' + h(l.name) + '" data-stop="1" data-call="' + h(l.id) + '">' + I.phone + '</a> <a class="sq btn-wa" href="https://wa.me/' + d + '" target="_blank" rel="noopener" aria-label="WhatsApp ' + h(l.name) + '" data-stop="1">' + I.wa + '</a>';
    return '<div class="actions2"><a class="btn btn-blue" href="tel:+' + d + '" data-call="' + h(l.id) + '">' + I.phone + 'Call</a><a class="btn btn-wa" href="https://wa.me/' + d + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp</a></div>';
  }
  function leadCard(l) {
    return '<article class="card' + tint(l) + '" id="lc-' + h(l.id) + '"><button class="lead-card" style="background:none;padding:0;display:flex;flex-direction:column;gap:8px" data-act="open" data-id="' + h(l.id) + '">' +
      '<div class="lc-top" style="width:100%"><div style="display:flex;flex-direction:column;gap:4px;min-width:0">' +
      '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap"><span class="lc-name">' + h(l.name) + '</span>' +
      (isNewSince(l) ? '<span class="tag new">NEW</span>' : '') + (l.returning ? '<span class="tag ret">RETURNING</span>' : '') + '</div>' +
      '<span class="lc-meta">' + metaLine(l) + '</span></div><span class="pill ' + statusClass(l.status) + '">' + h(l.status) + '</span></div>' +
      '<div class="row-between" style="width:100%">' + dueLine(l) + av(l.assigned) + '</div></button>' + contactLinks(l) + '</article>';
  }
  function leadRow(l) {
    var f = fuState(l);
    return '<tr id="lr-' + h(l.id) + '" class="row' + tint(l) + (S.selId === l.id ? ' sel' : '') + '" data-act="open" data-id="' + h(l.id) + '" tabindex="0">' +
      '<td><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><strong style="color:var(--blue)">' + h(l.name) + '</strong>' + (isNewSince(l) ? '<span class="tag new">NEW</span>' : '') + (l.returning ? '<span class="tag ret">RETURNING</span>' : '') + '</div><div class="hint" style="margin-top:2px">' + h(['Received ' + shortDate(l.date), srcLabel(l)].join(' · ')) + '</div></td>' +
      '<td class="c" style="max-width:180px"><span class="hint" style="font-size:13px;color:var(--ink)">' + h(pageName(l.page)) + '</span></td>' +
      '<td class="c c-guests" style="white-space:nowrap">' + h(paxShow(l.pax) || '—') + '</td>' +
      '<td class="c"><span class="pill ' + statusClass(l.status) + '">' + h(l.status) + '</span></td>' +
      '<td class="c">' + av(l.assigned, 32) + '</td>' +
      '<td class="c" style="font-weight:600;min-width:96px;color:' + (f === 'over' ? 'var(--red)' : (f ? 'var(--blue)' : 'var(--muted)')) + '">' + (f ? h(fuLabel(l.followUp)) : '—') + '</td>' +
      '<td class="c c-contact" style="white-space:nowrap">' + contactLinks(l, true) + '</td></tr>';
  }
  function leadTable(list) {
    return '<div class="lead-table-wrap"><table class="lead-table"><thead><tr><th>Name</th><th class="c">Landing page</th><th class="c c-guests">Guests</th><th class="c">Status</th><th class="c">Assigned to</th><th class="c">Follow-up</th><th class="c c-contact">Contact</th></tr></thead><tbody>' +
      list.slice(0, 400).map(leadRow).join('') + '</tbody></table>' + (list.length > 400 ? '<p class="hint" style="padding:12px">Showing 400 of ' + list.length + '. Search to narrow down.</p>' : '') + '</div>';
  }

  // ── Lead detail ── (every change saves itself; comments are added with their own button)
  function openLead(id) {
    var l = findLead(id); if (!l) return;
    S.selId = id;
    if (!S.edit || S.edit.id !== id) S.edit = { id: id, comment: '' };
    if (!isDesktop()) { S.sheet = { type: 'lead', id: id, fresh: true }; render(); var b = document.querySelector('.sheet-body'); if (b) b.scrollTop = 0; return; }
    // desktop: swap the side panel and the row highlight only
    var col = document.querySelector('.detail-col');
    if (!col) { S.view = 'leads'; return render(); }
    col.innerHTML = detailInner(l); col.scrollTop = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.lead-table tr.sel'), function (r) { r.classList.remove('sel'); });
    var row = document.getElementById('lr-' + id); if (row) row.classList.add('sel');
  }
  function returningText(r) {
    if (!r) return '';
    if (r.note) return h(r.note);
    var bits = 'First enquired ' + (r.date ? h(longDate(r.date)) : 'before') + (r.page ? ' on ' + h(r.page) : '') + (r.pax ? ' for ' + h(r.pax) + ' guests' : '') + '.';
    if (r.status) bits += ' Marked ' + h(r.status) + (r.assigned ? ' by ' + h(r.assigned) : '') + '.';
    return bits;
  }
  function histHtml(l) {
    var parts = String(l.comments || '').split(/\s*\|\|\s*|\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var rows = parts.reverse().map(function (p) {
      var m = p.match(/^(\d{1,2}[-\s.\/][A-Za-z]{3}|\d{1,2}\.\d{1,2})\s*(?:\(([^)]+)\))?\s*[:\-–]?\s*(.*)$/);
      if (m && m[3]) return '<div><b>' + h(m[1]) + '</b><span>' + h(m[3]) + (m[2] ? ' <span style="color:var(--muted2)">' + h(m[2]) + '</span>' : '') + '</span></div>';
      return '<div><b>Note</b><span>' + h(p) + '</span></div>';
    });
    rows.push('<div><b>' + h(shortDate(l.date)) + '</b><span>Filled in ' + h(pageName(l.page)) + ' · ' + h(srcLabel(l)) + (l.addedAt ? ' · ' + h(timeStr(new Date(l.addedAt))) : '') + '.</span></div>');
    return rows.join('');
  }
  function headHtml(l) {
    return '<div class="row-between" style="align-items:flex-start"><h2 class="d-name">' + h(l.name) + '</h2><span class="pill ' + statusClass(l.status) + '">' + h(l.status) + '</span></div>' +
      '<span class="hint" style="font-size:13px">Received ' + h(longDate(l.date)) + (l.addedAt ? ', ' + h(timeStr(new Date(l.addedAt))) : '') + ' · ' + h(pageName(l.page)) + '</span>' +
      '<span class="hint" style="font-size:13px;overflow-wrap:anywhere">From ' + h(srcLabel(l) + (l.campaign ? ' · ' + l.campaign : '')) + '</span>';
  }
  // Google Sheets once saved answers like "3 - 4" as a date; show them as the guest count again
  function paxShow(v) {
    var m = String(v || '').match(/^\w{3} (\w{3}) (\d{1,2}) \d{4} 00:00:00/);
    if (m) { var mi = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].indexOf(m[1]); if (mi >= 0) return (mi + 1) + ' - ' + Number(m[2]); }
    return String(v || '');
  }
  function pkgPrice(l) {
    var p = pageBy(l.page), list = !p ? [] : Array.isArray(p.packages) ? p.packages : String(p.packages || '').split(/\n/).map(function (x) { var b = x.split('|').map(function (y) { return y.trim(); }); return { name: b[0], price: b[1] || '', was: b[2] || '' }; });
    var k = list.filter(function (x) { return x.name === l.package; })[0];
    return k && k.price ? k.price : '';
  }
  function fuHtml(l) {
    var v = toLocalInput(l.followUp);
    return '<div class="row-between" style="margin-top:4px"><label class="lbl" for="ed-fu">Follow-up reminder</label>' + (v ? '<button class="linkish" data-act="preset" data-v="clear" style="color:var(--red);font-size:13px">Clear</button>' : '') + '</div>' +
      '<div class="preset-row">' + preset('tomorrow', 'Tomorrow 10 AM') + preset('2d', 'In 2 days') + '</div>' +
      '<input id="ed-fu" type="datetime-local" class="inp" data-edit="followUp" value="' + h(v) + '">' +
      '<span class="hint">' + (v ? 'Reminder set – you’ll get a notification at this time.' : 'You’ll get a notification at this time.') + '</span>';
  }
  function peopleFor(l) {
    // the admin looks after the app, not the leads, so isn't offered as an assignee
    var people = D().users.filter(function (u) { return u.active && u.role !== 'Admin' && (u.pages || []).indexOf(l.page) >= 0; }).map(function (u) { return u.name; });
    if (l.assigned && people.indexOf(l.assigned) < 0) people.unshift(l.assigned);
    return people;
  }
  function detailInner(l) {
    var d = digits(l.mobile), statuses = (D().statuses || []).slice();
    if (statuses.indexOf(l.status) < 0) statuses.unshift(l.status);
    var draft = S.edit && S.edit.id === l.id ? S.edit.comment : '';
    return '<div id="detail-box" data-id="' + h(l.id) + '" style="display:contents">' +
      '<section id="d-head" style="display:flex;flex-direction:column;gap:6px">' + headHtml(l) + '</section>' +
      (l.returning ? '<div class="ret-banner">' + I.ret + '<div><strong>Returning lead.</strong> ' + returningText(l.returning) + '</div></div>' : '') +
      '<div class="qa">' +
      (d ? '<a class="btn btn-blue" href="tel:+' + d + '" data-call="' + h(l.id) + '">' + I.phone + 'Call</a><a class="btn btn-wa" href="https://wa.me/' + d + '" target="_blank" rel="noopener">' + I.wa + 'WhatsApp</a>' : '<span class="btn btn-line" style="grid-column:span 2">No phone number</span>') +
      (validEmail(l.email) ? '<a class="btn btn-line" href="mailto:' + h(l.email.trim()) + '">' + I.mail + 'Email</a>' : '<span class="btn btn-line" aria-disabled="true" style="opacity:.5">' + I.mail + 'Email</span>') +
      '</div>' +
      '<div class="grid2">' +
      kv('Guests', paxShow(l.pax) || '—', l.package ? 'sec' : 'full sec') + (l.package ? kv('Package', l.package, 'sec', pkgPrice(l)) : '') +
      kv('Mobile', d ? prettyPhone(l.mobile) : (l.mobile || '—'), 'full sec') + kv('Email', l.email || '—', 'full') + '</div>' +
      '<div class="box"><label class="lbl" for="ed-status">Status</label><select id="ed-status" class="inp" data-edit="status">' +
      statuses.map(function (s) { return '<option' + (s === l.status ? ' selected' : '') + '>' + h(s) + '</option>'; }).join('') + '</select>' +
      '<label class="lbl" for="ed-assigned" style="margin-top:4px">Assigned to</label><div style="display:flex;gap:10px;align-items:center"><span id="d-av">' + av(l.assigned, 40) + '</span><select id="ed-assigned" class="inp" data-edit="assigned"><option value="">Unassigned</option>' +
      peopleFor(l).map(function (n) { return '<option' + (n === l.assigned ? ' selected' : '') + '>' + h(n) + '</option>'; }).join('') + '</select></div>' +
      '<div id="d-fu" style="display:flex;flex-direction:column;gap:10px">' + fuHtml(l) + '</div>' +
      '<span class="hint" style="color:var(--muted2)">Changes save to the sheet straight away.</span></div>' +
      '<div class="box"><label class="lbl" for="ed-comment">Add comment</label><textarea id="ed-comment" class="inp" rows="3" data-edit="comment" placeholder="What happened on this call?">' + h(draft) + '</textarea>' +
      '<div class="add-row"><button class="btn btn-blue" data-act="addComment">Add to history</button></div>' +
      '<div class="lbl" style="color:var(--muted2);margin-top:4px">History</div><div class="hist" id="d-hist">' + histHtml(l) + '</div></div>' +
      '</div>';
  }
  function kv(k, v, cls, sub) { return '<div class="kv' + (cls ? ' ' + cls : '') + '"><span>' + h(k) + '</span><b>' + h(v) + '</b>' + (sub ? '<span style="font-size:14px;color:var(--muted)">' + h(sub) + '</span>' : '') + '</div>'; }
  function preset(v, label) { return '<button class="chip" data-act="preset" data-v="' + v + '">' + label + '</button>'; }

  // ── Reminders ──
  function remindersView() {
    var me = D().me.name;
    var list = D().leads.filter(function (l) { return fuState(l) && (isAdmin() || l.assigned === me); })
      .sort(function (a, b) { return new Date(a.followUp) - new Date(b.followUp); });
    var g = { over: [], today: [], later: [] };
    list.forEach(function (l) { g[fuState(l)].push(l); });
    function group(title, arr) { return arr.length ? '<h2 class="section-label">' + title + ' · ' + arr.length + '</h2>' + (isDesktop() ? '<div class="cards-2">' + arr.map(leadCard).join('') + '</div>' : arr.map(leadCard).join('')) : ''; }
    return '<header class="page-head"><div><h1>Reminders</h1><p>' + (isAdmin() ? 'Follow-ups across the team' : 'Your follow-ups, earliest first') + '</p></div></header>' +
      '<div class="page">' + (list.length ? group('Overdue', g.over) + group('Today', g.today) + group('Coming up', g.later)
        : '<div class="empty"><strong>No reminders set</strong>Open a lead and choose a follow-up time – it will show here and you’ll get a notification.</div>') + '</div>';
  }

  // ── Landing pages ──
  function membersOf(slug) {
    return D().users.filter(function (u) { return u.active && u.role !== 'Admin' && (u.pages || []).indexOf(slug) >= 0; }).map(function (u) { return u.name; });
  }
  function pct(a, b) { return b ? Math.round(a / b * 1000) / 10 + '%' : '—'; }
  function shortUrl(slug) { return (location.host + BASE + 'p.html?' + slug).replace(/^www\./, ''); }
  function coverStyle(url) {
    if (!url) return '';
    var fb = String(url).match(/googleusercontent\.com\/d\/([\w-]+)/);
    return 'background-image:url(\'' + String(url).replace(/'/g, '%27') + '\')' + (fb ? ',url(\'https://drive.google.com/thumbnail?id=' + fb[1] + '&sz=w800\')' : '');
  }
  function pagesView() {
    var all = pagesAll();
    var groups = [['Live', all.filter(function (p) { return p.state === 'live'; })], ['Paused or starting later', all.filter(function (p) { return p.state === 'paused' || p.state === 'upcoming'; })],
      ['Ended', all.filter(function (p) { return p.state === 'ended' || p.state === 'archived'; })]];
    var head = '<header class="page-head"><div><h1>Landing pages</h1><p>' + (isAdmin() ? 'Build a page, share its link, and leads arrive here' : 'Pages whose leads you look after') + '</p></div>' +
      (isAdmin() ? '<div style="display:flex;gap:6px"><button class="icon-btn mob-only" data-act="nav" data-v="access" aria-label="Team and access">' + I.access + '</button><button class="btn btn-blue" style="padding:0 16px;height:40px;border-radius:20px" data-act="pageForm">' + I.plus + 'New page</button></div>' : '') + '</header>';
    if (!all.length) return head + '<div class="page"><div class="empty"><strong>No landing pages yet</strong>' + (isAdmin() ? 'Tap New page to build your first one: add a cover image, a headline and the guest options, then share the link in your ads.' : 'Your admin will add you to a page.') + '</div></div>';
    function card(p) {
      var st = p.stats || { total: 0, won: 0 }, mem = membersOf(p.slug);
      return '<article class="lp-card">' +
        '<div class="lp-card-cover" style="' + coverStyle(p.cover) + ';--brand:' + h(p.color || '#002F61') + '">' + stateTag(p) + '</div>' +
        '<div class="lp-card-body"><div class="row-between" style="align-items:flex-start;gap:10px"><div style="min-width:0"><h3>' + h(p.name) + '</h3>' +
        '<p class="hint" style="margin:2px 0 0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + h(p.headline || '') + '</p></div></div>' +
        '<div class="link-row"><span>' + I.link + '<span class="url">' + h(shortUrl(p.slug)) + '</span></span><button class="linkish" data-act="copyLink" data-v="' + h(p.slug) + '">Copy</button></div>' +
        '<div class="mini-stats"><div><b>' + (p.people || 0).toLocaleString() + '</b><span>People</span></div><div><b>' + st.total + '</b><span>Leads</span></div><div><b>' + pct(st.total, p.people) + '</b><span>Conversion</span></div><div><b>' + st.won + '</b><span>Booked</span></div></div>' +
        '<div class="hint" style="font-size:12.5px">' + (p.starts ? p.starts.toLocaleString() + ' started the form · ' : '') + (p.views || 0).toLocaleString() + ' page opens in total (incl. repeat visits)</div>' +
        (isAdmin() ? '<div class="hint" style="font-size:12.5px">' + (mem.length ? 'Team: ' + h(mem.join(', ')) : 'Nobody on the team yet') + ' · ' + h(assignLabel(p.assign)) + '</div>' : (p.brief ? '<p class="brief"><strong>Brief:</strong> ' + h(p.brief) + '</p>' : '')) +
        '<div class="card-actions"><button class="btn btn-blue" data-act="viewPage" data-v="' + h(p.slug) + '">View leads</button>' +
        '<button class="btn btn-line" data-act="sharePage" data-v="' + h(p.slug) + '">' + I.share + 'Share</button>' +
        '<button class="btn btn-line" data-act="qrPage" data-v="' + h(p.slug) + '">' + I.qr + 'QR</button>' +
        '<a class="btn btn-line" href="' + h(pageUrl(p.slug)) + '" target="_blank" rel="noopener" data-stop="1">' + I.open + 'Open</a>' +
        (isAdmin() ? '<button class="btn btn-line" data-act="pageForm" data-v="' + h(p.slug) + '">Edit</button>' : '') + '</div></div></article>';
    }
    return head + '<div class="page">' + groups.filter(function (g) { return g[1].length; }).map(function (g) {
      return '<h2 class="section-label">' + g[0] + ' · ' + g[1].length + '</h2><div class="lp-grid">' + g[1].map(card).join('') + '</div>';
    }).join('') + '</div>';
  }
  function assignLabel(a) { return !a || a === 'Unassigned' ? 'New leads stay unassigned' : (a === 'Round robin' ? 'New leads shared in turn' : 'New leads go to ' + a.split(' ')[0]); }

  // ── Page editor (admin) ──
  var SWATCHES = ['#002F61', '#06937E', '#007293', '#9B2242', '#7A4E2D', '#B08D57', '#1E5631', '#14171F'];
  function slugify(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50); }
  function pageForm(slug) {
    var p = slug ? pageBy(slug) : null;
    var f = p ? {
      slug: p.slug, name: p.name, status: p.status || 'Live', start: p.start || '', end: p.end || '', headline: p.headline, subtext: p.subtext, cover: p.cover, logo: p.logo,
      color: p.color || '#002F61', button: p.button, paxLabel: p.paxLabel, paxOptions: (p.paxOptions || []).join('\n'), emailMode: p.emailMode || (p.emailRequired === false ? 'optional' : 'required'),
      eyebrow: p.eyebrow || '', details: p.details || '', packages: p.packagesText != null ? p.packagesText : typeof p.packages === 'string' ? p.packages : (p.packages || []).map(function (k) { return [k.name, k.price, k.was].filter(String).join(' | '); }).join('\n'), offerNote: p.offerNote || '', buttonNote: p.buttonNote || '',
      thanksTitle: p.thanksTitle, thanksText: p.thanksText, whatsapp: p.whatsapp, privacy: p.privacy, assign: p.assign || 'Unassigned', alertEmails: p.alertEmails, pixel: p.pixel, ga4: p.ga4, brief: p.brief
    } : {
      slug: '', name: '', status: 'Live', start: '', end: '', headline: '', subtext: '', cover: '', logo: '', color: '#002F61', button: 'Send my enquiry',
      paxLabel: 'Number of guests', paxOptions: '2\n3 - 4\n5 - 6\n7+', emailMode: 'optional', eyebrow: '', details: '', packages: '', offerNote: '', buttonNote: 'Our team will contact you shortly to confirm your booking.', thanksTitle: 'Thank you!',
      thanksText: 'We’ve received your details and our team will be in touch shortly.', whatsapp: '', privacy: 'By sending this form you agree that our team may contact you about your enquiry.',
      assign: 'Unassigned', alertEmails: '', pixel: '', ga4: '', brief: ''
    };
    S.sheet = { type: 'pageEdit', fresh: true, isNew: !p, f: f, members: p ? membersOf(p.slug) : [], slugTouched: !!p, tab: 'edit', uploading: '' };
    render();
  }
  function pf(k, label, opts) {
    opts = opts || {}; var f = S.sheet.f, v = f[k] == null ? '' : f[k], id = 'pf-' + k;
    var input = opts.area ? '<textarea id="' + id + '" class="inp" rows="' + (opts.rows || 3) + '" data-pf="' + k + '" placeholder="' + h(opts.ph || '') + '">' + h(v) + '</textarea>'
      : '<input id="' + id + '" class="inp" data-pf="' + k + '" value="' + h(v) + '" placeholder="' + h(opts.ph || '') + '"' + (opts.type ? ' type="' + opts.type + '"' : '') + (opts.mode ? ' inputmode="' + opts.mode + '"' : '') + (opts.dis ? ' disabled' : '') + '>';
    return '<label class="fld" for="' + id + '"><span class="lbl">' + h(label) + '</span>' + input + (opts.hint ? '<span class="hint">' + opts.hint + '</span>' : '') + '</label>';
  }
  function imgField(kind, label, hint) {
    var f = S.sheet.f, url = f[kind], busy = S.sheet.uploading === kind;
    return '<div class="fld"><span class="lbl">' + h(label) + '</span><div class="img-pick ' + kind + '">' +
      '<div class="img-thumb" style="' + coverStyle(url) + '">' + (url ? '' : I.image) + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;align-items:flex-start;min-width:0;flex:1">' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-blue sm" data-act="pfUpload" data-v="' + kind + '"' + (busy ? ' disabled' : '') + '>' + (busy ? '<span class="spin sm"></span>Uploading…' : (url ? 'Change' : 'Upload')) + '</button>' +
      (url ? '<button class="btn btn-line sm" data-act="pfClearImg" data-v="' + kind + '">Remove</button>' : '') + '</div>' +
      '<span class="hint">' + hint + '</span></div></div>' +
      '<input class="inp sm" data-pf="' + kind + '" value="' + h(/^data:/.test(url || '') ? '' : (url || '')) + '" placeholder="…or paste an image link" aria-label="' + h(label) + ' link"></div>';
  }
  function pageFormHtml() {
    var s = S.sheet, f = s.f, people = D().users.filter(function (u) { return u.active && u.role !== 'Admin'; });
    var assignOpts = [['Unassigned', 'Nobody – leave unassigned']].concat(people.map(function (u) { return [u.name, u.name]; })).concat([['Round robin', 'Share in turn among the team']]);
    var form = '<div class="pf">' +
      '<section class="box"><h3 class="pf-h">Page</h3>' +
      pf('name', 'Page name (for your team)', { ph: 'e.g. Winter Weddings 2027' }) +
      '<label class="fld" for="pf-slug"><span class="lbl">Link</span><div class="slug-row"><span>' + h(shortUrl('').length > 22 ? '…' + shortUrl('').slice(-18) : shortUrl('')) + '</span><input id="pf-slug" class="inp" data-pf="slug" value="' + h(f.slug) + '" placeholder="winter-weddings"' + (s.isNew ? '' : ' disabled') + ' autocapitalize="off" spellcheck="false"></div>' +
      '<span class="hint">' + (s.isNew ? 'Small letters, numbers and dashes. It can’t change once the page is created.' : 'The link stays the same so your ads and QR codes keep working.') + '</span></label>' +
      '<div class="fld"><span class="lbl">Status</span><div class="seg light">' + ['Live', 'Paused'].map(function (t) { return '<button data-act="pfStatus" data-v="' + t + '" class="' + (f.status === t ? 'on' : '') + '">' + t + '</button>'; }).join('') + '</div>' +
      '<span class="hint">Paused pages show “Back soon” instead of the form.</span></div>' +
      '<div class="two">' + pf('start', 'Opens on (optional)', { type: 'date' }) + pf('end', 'Closes after (optional)', { type: 'date' }) + '</div></section>' +

      '<section class="box"><h3 class="pf-h">Look</h3>' +
      imgField('cover', 'Cover image', 'A wide photo works best (at least 1600 px across).') +
      imgField('logo', 'Logo (optional)', 'Shown in a white tile on the cover. PNG with a clear background is ideal.') +
      '<div class="fld"><span class="lbl">Brand colour</span><div class="swatches">' + SWATCHES.map(function (c) { return '<button class="sw' + (f.color.toLowerCase() === c.toLowerCase() ? ' on' : '') + '" style="background:' + c + '" data-act="pfColor" data-v="' + c + '" aria-label="Colour ' + c + '"></button>'; }).join('') +
      '<label class="sw custom" aria-label="Pick any colour"><input type="color" data-pf="color" value="' + h(f.color) + '"><span>+</span></label></div><span class="hint">Used for the button and the selected guest option.</span></div></section>' +

      '<section class="box"><h3 class="pf-h">Words</h3>' +
      pf('eyebrow', 'Small label above the headline (optional)', { ph: 'Limited-time flash sale' }) +
      pf('headline', 'Headline', { ph: '30% off Christmas Eve Dinner' }) +
      pf('details', 'Date, time & venue (optional)', { ph: 'The Gourmet Yard · 24 Dec · 7:00 – 10:30 PM' }) +
      pf('subtext', 'Intro text (keep it to one or two lines)', { area: true, ph: 'Your festive dinner, now at an exclusive price.' }) + '</section>' +

      '<section class="box"><h3 class="pf-h">Offer</h3>' +
      pf('packages', 'Packages & prices (optional, one per line)', { area: true, rows: 3, ph: 'Soft Package | AED 139 | AED 199\nHouse Package | AED 209 | AED 299', hint: 'Name | price | old price. The old price shows crossed out. With two or more packages, guests can also pick one in the form.' }) +
      pf('offerNote', 'Deadline or urgency line (optional)', { ph: '30% off for bookings made 14 – 20 Dec' }) + '</section>' +

      '<section class="box"><h3 class="pf-h">Form</h3>' +
      pf('paxLabel', 'Guests question', { ph: 'Number of guests' }) +
      pf('paxOptions', 'Guest options (one per line)', { area: true, rows: 4, ph: 'Less than 50\n50 - 100\n100 - 200\n200+' }) +
      '<div class="fld"><span class="lbl">Email</span><div class="seg light">' + [['required', 'Required'], ['optional', 'Optional'], ['hidden', 'Don’t ask']].map(function (t) { return '<button data-act="pfEmail" data-v="' + t[0] + '" class="' + (f.emailMode === t[0] ? 'on' : '') + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<span class="hint">Name and mobile are always asked. Fewer fields usually means more people finish the form.</span></div>' +
      pf('button', 'Button text', { ph: 'Request my table' }) +
      pf('buttonNote', 'Reassurance under the button (optional)', { ph: 'Our team will contact you shortly to confirm your booking.' }) +
      pf('privacy', 'Small print under the button (optional)', { area: true, rows: 2 }) + '</section>' +

      '<section class="box"><h3 class="pf-h">After sending</h3>' +
      pf('thanksTitle', 'Thank-you title', { ph: 'Thank you!' }) + pf('thanksText', 'Thank-you message', { area: true }) +
      pf('whatsapp', 'WhatsApp number (optional)', { mode: 'tel', ph: '+971 50 000 0000', hint: 'Adds “Prefer WhatsApp? Chat with us” under the form and a WhatsApp button on the thank-you screen.' }) + '</section>' +

      '<section class="box"><h3 class="pf-h">Team</h3>' +
      '<div class="fld"><span class="lbl">Who works these leads</span><div class="preset-row">' +
      (people.length ? people.map(function (u) { var on = s.members.indexOf(u.name) >= 0; return '<button class="toggle-chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="pfMember" data-v="' + h(u.name) + '">' + (on ? '✓ ' : '+ ') + h(u.name) + '</button>'; }).join('') : '<span class="hint">Add team members in Team &amp; access first.</span>') +
      '</div><span class="hint">They see this page’s leads and get a notification for each new one.</span></div>' +
      '<label class="fld" for="pf-assign"><span class="lbl">Assign new leads to</span><select id="pf-assign" class="inp" data-pf="assign">' + assignOpts.map(function (o) { return '<option value="' + h(o[0]) + '"' + (f.assign === o[0] ? ' selected' : '') + '>' + h(o[1]) + '</option>'; }).join('') + '</select><span class="hint">Pick a person and every new lead from this page goes straight to them. Choose Nobody and new leads stay unassigned.</span></label>' +
      pf('brief', 'Brief for the team (optional)', { area: true, ph: 'Offer, price per person, what to push…' }) +
      pf('alertEmails', 'Also email each new lead to (optional)', { type: 'email', ph: 'events@yourhotel.com, manager@yourhotel.com' }) + '</section>' +

      '<section class="box"><h3 class="pf-h">Ad tracking (optional)</h3>' +
      pf('pixel', 'Meta Pixel ID', { mode: 'numeric', ph: '123456789012345', hint: 'Counts a “Lead” in Meta Ads Manager each time the form is sent.' }) +
      pf('ga4', 'Google Analytics 4 ID', { ph: 'G-XXXXXXXXXX' }) +
      '<p class="hint" style="margin:0">Tip: add <b>?utm_source=instagram</b> (or facebook, google…) after the link in each ad, so the team can see where every lead came from.</p></section>' +
      '</div>';
    var preview = '<div class="pv-frame"><div class="pv-bar"><span></span><span></span><span></span></div><div class="pv-screen" id="pf-preview"></div></div>';
    if (isDesktop()) return '<div class="pf-split"><div class="pf-col">' + form + '</div><div class="pf-pv"><div class="pv-label">Live preview</div>' + preview + (s.isNew ? '' : '<a class="linkish" href="' + h(pageUrl(f.slug)) + '" target="_blank" rel="noopener" style="font-size:13px;text-align:center">Open the live page ↗</a>') + '</div></div>';
    return '<div class="seg" role="tablist" style="margin-bottom:4px"><button role="tab" data-act="pfTab" data-v="edit" class="' + (s.tab === 'edit' ? 'on' : '') + '">Edit</button><button role="tab" data-act="pfTab" data-v="preview" class="' + (s.tab === 'preview' ? 'on' : '') + '">Preview</button></div>' +
      (s.tab === 'preview' ? '<div class="pv-mobile" id="pf-preview"></div>' : form);
  }
  function formPage() {
    var f = S.sheet.f;
    return { slug: f.slug, name: f.name, state: 'live', headline: f.headline, subtext: f.subtext, cover: f.cover, logo: f.logo, color: f.color, button: f.button,
      paxLabel: f.paxLabel, paxOptions: String(f.paxOptions || '').split(/\s*[\n,]\s*/).filter(String), emailMode: f.emailMode, emailRequired: f.emailMode === 'required',
      eyebrow: f.eyebrow, details: f.details, packages: f.packages, offerNote: f.offerNote, buttonNote: f.buttonNote,
      thanksTitle: f.thanksTitle, thanksText: f.thanksText, whatsapp: f.whatsapp, privacy: f.privacy };
  }
  var pvTimer;
  function updatePreview(now) {
    clearTimeout(pvTimer);
    pvTimer = setTimeout(function () {
      var el = document.getElementById('pf-preview'); if (!el || !window.Landing || !S.sheet || S.sheet.type !== 'pageEdit') return;
      var y = el.scrollTop;
      window.Landing.render(el, formPage(), { preview: true, narrow: true, thanks: S.sheet.pvThanks, submit: function () { return new Promise(function (r) { setTimeout(r, 500); }); } });
      el.scrollTop = y;
    }, now ? 0 : 160);
  }
  // pictures are shrunk on the device before upload: covers to 1600 px wide, logos to 480 px
  function pickImage(kind) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var file = inp.files && inp.files[0]; if (!file) return;
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = kind === 'cover' ? 1600 : 480, w = img.naturalWidth, hgt = img.naturalHeight, sc = Math.min(1, max / Math.max(w, kind === 'cover' ? w : hgt));
        var c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(hgt * sc);
        var ctx = c.getContext('2d'), png = kind === 'logo' && /png|svg|webp/.test(file.type);
        if (!png) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); }
        ctx.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var data = png ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.82);
        if (png && data.length > 700000) data = c.toDataURL('image/jpeg', 0.85);
        S.sheet.uploading = kind; rerenderKeepScroll();
        api('upload', { kind: kind, data: data }).then(function (r) {
          if (!S.sheet || S.sheet.type !== 'pageEdit') return;
          S.sheet.uploading = ''; S.sheet.f[kind] = r.url; rerenderKeepScroll(); toast(kind === 'cover' ? 'Cover image added' : 'Logo added');
        }).catch(function (e) { if (S.sheet) S.sheet.uploading = ''; rerenderKeepScroll(); toast(e.message, true); });
      };
      img.onerror = function () { toast('That file isn’t a picture we can read', true); };
      img.src = url;
    };
    inp.click();
  }
  function savePage() {
    var s = S.sheet, f = s.f;
    if (s.uploading) return toast('Wait for the picture to finish uploading', true);
    if (!String(f.name || '').trim()) return toast('Give the page a name', true);
    if (!/^[a-z0-9][a-z0-9-]{1,59}$/.test(f.slug || '')) return toast('The link can use small letters, numbers and dashes only', true);
    if (f.end && f.start && f.end < f.start) return toast('The closing date is before the opening date', true);
    if (f.alertEmails && String(f.alertEmails).split(/[,;\s]+/).filter(String).some(function (e) { return !validEmail(e); })) return toast('One of the alert emails doesn’t look right', true);
    var opts = String(f.paxOptions || '').split(/\s*[\n,]\s*/).filter(String);
    if (!opts.length) return toast('Add at least one guest option', true);
    var page = {}; Object.keys(f).forEach(function (k) { page[k] = f[k]; }); page.paxOptions = opts.join(', ');
    page.name = String(f.name).trim();
    S.saving = true; rerenderKeepScroll();
    api('pageSave', { isNew: s.isNew, page: page, members: s.members }).then(function () {
      S.saving = false; S.sheet = null; toast(s.isNew ? 'Page created – copy its link from the Pages tab' : 'Page saved'); return loadData(true);
    }).then(function () { render(); }).catch(function (e) { S.saving = false; rerenderKeepScroll(); toast(e.message, true); });
  }

  // ── sharing ──
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t);
    var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {} ta.remove(); return Promise.resolve();
  }
  function showQr(slug) {
    var p = pageBy(slug); if (!p || !window.qrcode) return;
    var url = pageUrl(slug) + '&utm_source=qr';
    var q = window.qrcode(0, 'M'); q.addData(url); q.make();
    var n = q.getModuleCount(), cell = 10, m = 4, size = (n + m * 2) * cell;
    var c = document.createElement('canvas'); c.width = c.height = size;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, size, size); x.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * cell, (r + m) * cell, cell, cell);
    var png = c.toDataURL('image/png');
    var el = document.createElement('div'); el.id = 'qr'; el.className = 'overlay'; el.setAttribute('data-act', 'qrClose');
    el.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="qr-t"><div class="dialog-top" style="padding-bottom:8px"><h2 id="qr-t">' + h(p.name) + '</h2>' +
      '<img src="' + png + '" alt="QR code for ' + h(p.name) + '" style="width:220px;height:220px;image-rendering:pixelated;border-radius:12px;margin-top:6px">' +
      '<p class="hint" style="margin:0;word-break:break-all">' + h(shortUrl(slug)) + '</p><p class="hint" style="margin:0">Leads who scan it show “QR code” as their source.</p></div>' +
      '<div class="dialog-body"><div class="dialog-actions"><a class="strong" href="' + png + '" download="' + h(slug) + '-qr.png" style="display:flex;align-items:center;justify-content:center;height:50px;text-decoration:none;color:var(--blue)">Download QR</a><button data-act="qrClose">Close</button></div></div></div>';
    document.body.appendChild(el);
  }

  // ── Team & access (admin) ──
  function accessView() {
    if (!isAdmin()) return leadsView();
    var pages = pagesAll().slice().sort(function (a, b) { return (a.state === 'live' ? 0 : 1) - (b.state === 'live' ? 0 : 1); });
    var people = D().users.filter(function (u) { return u.role !== 'Admin'; });
    var cards = people.map(function (u) {
      return '<article class="box" style="gap:10px' + (u.active ? '' : ';opacity:.6') + '"><div style="display:flex;align-items:center;gap:10px">' + av(u.name, 40) +
        '<div style="flex:1;min-width:0"><strong style="color:var(--blue);font-size:15px">' + h(u.name) + '</strong><div class="hint">' + h(u.team || 'No team') + ' · ' + plural((u.pages || []).length, 'page') + (u.hasPin ? '' : ' · passcode not set') + (u.active ? '' : ' · switched off') + '</div></div>' +
        '<button class="linkish" style="font-size:12px" data-act="resetPin" data-v="' + h(u.name) + '">Reset passcode</button></div>' +
        (pages.length ? '<div class="preset-row">' + pages.map(function (p) {
          var on = (u.pages || []).indexOf(p.slug) >= 0;
          return '<button class="toggle-chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-act="toggleAccess" data-user="' + h(u.name) + '" data-v="' + h(p.slug) + '"' + (p.state === 'live' ? '' : ' style="opacity:.75"') + '>' + (on ? '✓ ' : '+ ') + h(p.name) + (p.state === 'live' ? '' : ' (' + p.state + ')') + '</button>';
        }).join('') + '</div>' : '<span class="hint">Create a landing page, then tick it here.</span>') +
        '<div style="display:grid;grid-template-columns:1fr 1fr auto;gap:8px;align-items:end"><label class="hint">Team<input class="inp" style="height:40px;margin-top:4px" value="' + h(u.team || '') + '" placeholder="e.g. Events" data-userfield="team" data-user="' + h(u.name) + '"></label>' +
        '<label class="hint">Email for 10 AM summary<input class="inp" style="height:40px;margin-top:4px" type="email" value="' + h(u.email || '') + '" placeholder="name@hilton.com" data-userfield="email" data-user="' + h(u.name) + '"></label>' +
        '<button class="btn btn-line" style="height:40px;padding:0 12px;font-size:13px" data-act="toggleActive" data-v="' + h(u.name) + '">' + (u.active ? 'Switch off' : 'Switch on') + '</button></div>' +
        '<div style="display:flex;gap:14px;align-items:center"><button class="btn btn-line" style="height:36px;padding:0 14px;font-size:13px" data-act="pickPhoto" data-user="' + h(u.name) + '">' + (photoUrl(u) ? 'Change photo' : 'Upload photo') + '</button>' +
        (photoUrl(u) ? '<button class="linkish" style="font-size:13px;color:var(--red)" data-act="removePhoto" data-user="' + h(u.name) + '">Remove photo</button>' : '') + '</div></article>';
    }).join('');
    return '<header class="page-head"><div><h1>Team &amp; access</h1><p>Tick a landing page to let that person see its leads and get its notifications</p></div><button class="icon-btn mob-only" data-act="nav" data-v="pages" aria-label="Back to pages">' + I.back + '</button></header>' +
      '<div class="page">' + (people.length ? (isDesktop() ? '<div class="cards-2">' + cards + '</div>' : cards) : '<div class="empty"><strong>No team members yet</strong>Add the people who will follow up on leads below.</div>') +
      '<div class="box"><div class="lbl">Add team member</div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px">' +
      '<input class="inp" id="nu-name" placeholder="Full name" aria-label="Name"><input class="inp" id="nu-team" placeholder="Team (e.g. Events)" aria-label="Team"><input class="inp" id="nu-email" type="email" placeholder="Email (optional)" aria-label="Email"></div>' +
      '<button class="btn btn-blue" data-act="addUser">' + I.plus + 'Add member</button><span class="hint">They sign in by picking their name and choosing a 4-digit passcode.</span></div></div>';
  }

  // ── Dashboard ──
  function dashboardView() {
    var admin = isAdmin();
    var scope = S.dashScope || (admin ? 'team' : 'mine');
    var slug = S.dashPage || '', me = D().me.name;
    var leads = leadsOf(slug).filter(function (l) { return l.status !== 'Duplicate' && l.status !== 'Spam' && (scope === 'team' || l.assigned === me); });
    var pages = slug ? [pageBy(slug)].filter(Boolean) : pagesAll();
    var views = pages.reduce(function (a, p) { return a + (p.people || 0); }, 0);
    var closed = closedList(), n = leads.length;
    function cnt(fn) { return leads.filter(fn).length; }
    var k = {
      total: n, newl: cnt(function (l) { return /^New/.test(l.status); }),
      prog: cnt(function (l) { return closed.indexOf(l.status) < 0 && !/^New/.test(l.status); }),
      won: cnt(function (l) { return isWon(l.status); }),
      lost: cnt(function (l) { return isLost(l.status); }), ret: cnt(function (l) { return l.returning; })
    };
    function share(x) { return n ? Math.round(x / n * 100) + '% of leads' : '—'; }
    function bars(entries, color) {
      var max = Math.max.apply(null, entries.map(function (e) { return e[1]; }).concat([1]));
      return '<div class="bars">' + entries.map(function (e) {
        return '<div class="bar-row"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + h(e[0]) + '">' + h(e[0]) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + Math.max(3, Math.round(e[1] / max * 100)) + '%;background:' + (typeof color === 'function' ? color(e[0]) : color) + '"></div></div><b>' + e[1] + '</b></div>';
      }).join('') + '</div>';
    }
    function group(fn, limit, order) {
      var m = {}; leads.forEach(function (l) { var v = fn(l) || '—'; m[v] = (m[v] || 0) + 1; });
      var arr = Object.keys(m).map(function (x) { return [x, m[x]]; });
      if (order) arr.sort(function (a, b) { var i = order.indexOf(a[0]), j = order.indexOf(b[0]); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
      else arr.sort(function (a, b) { return b[1] - a[1]; });
      return limit ? arr.slice(0, limit) : arr;
    }
    var colorFor = function (s) { var c = statusClass(s); return { 's-new': '#686B8C', 's-contact': '#007293', 's-qual': '#06937E', 's-prop': '#002F61', 's-fu': '#005670', 's-visit': '#00614F', 's-won': '#00614F', 's-lost': '#A39994' }[c]; };
    var paxOrder = []; pages.forEach(function (p) { (p.paxOptions || []).forEach(function (o) { if (paxOrder.indexOf(o) < 0) paxOrder.push(o); }); });
    var byDay = {}; leads.forEach(function (l) { if (l.date) byDay[l.date] = (byDay[l.date] || 0) + 1; });
    var dayKeys = Object.keys(byDay).sort().slice(isDesktop() ? -21 : -7);
    var maxD = Math.max.apply(null, dayKeys.map(function (d) { return byDay[d]; }).concat([1]));
    var avg = dayKeys.length ? Math.round(dayKeys.reduce(function (a, d) { return a + byDay[d]; }, 0) / dayKeys.length * 10) / 10 : 0;
    // per page
    var pageRows = pages.map(function (p) {
      var pl = leads.filter(function (l) { return l.page === p.slug; });
      var won = pl.filter(function (l) { return isWon(l.status); }).length;
      return '<tr><td><strong style="color:var(--blue)">' + h(p.name) + '</strong> ' + stateTag(p) + '</td><td class="num">' + (p.views || 0).toLocaleString() + '</td><td class="num"><b>' + pl.length + '</b></td><td class="num">' + pct(pl.length, p.views) + '</td><td class="num" style="color:var(--teal-ink);font-weight:700">' + won + '</td><td class="num">' + pct(won, pl.length) + '</td></tr>';
    }).join('');
    // team
    var people = {}; leads.forEach(function (l) { var a = l.assigned || 'Unassigned'; (people[a] = people[a] || []).push(l); });
    var teamTable = Object.keys(people).sort(function (a, b) { return people[b].length - people[a].length; }).map(function (p) {
      var pr = people[p]; function c(fn) { return pr.filter(fn).length; }
      return '<tr><td><span class="who">' + av(p === 'Unassigned' ? '' : p, 26) + '<strong style="color:var(--blue)">' + h(p) + '</strong></span></td><td class="num"><b>' + pr.length + '</b></td><td class="num">' + c(function (l) { return /^New/.test(l.status); }) + '</td><td class="num">' + c(function (l) { return closed.indexOf(l.status) < 0 && !/^New/.test(l.status); }) + '</td><td class="num" style="color:var(--teal-ink);font-weight:700">' + c(function (l) { return isWon(l.status); }) + '</td><td class="num">' + c(function (l) { return isLost(l.status); }) + '</td></tr>';
    }).join('');
    var label = slug ? pageName(slug) : 'All landing pages';
    var head = '<header class="lt"><div class="lt-row"><div><h1>Dashboard</h1><p>' + h(label) + ' · ' + plural(n, 'lead') + '</p></div></div>' +
      '<label class="camp-pick"><span class="live-dot"></span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + h(label) + '</span>' + I.down + pageSelect(slug, 'dashPage') + '</label>' +
      (admin ? '' : '<div class="seg" role="tablist" style="margin-top:6px"><button role="tab" aria-selected="' + (scope === 'mine') + '" class="' + (scope === 'mine' ? 'on' : '') + '" data-act="dashScope" data-v="mine">My leads</button><button role="tab" aria-selected="' + (scope === 'team') + '" class="' + (scope === 'team' ? 'on' : '') + '" data-act="dashScope" data-v="team">Team</button></div>') +
      '</header>';
    if (!n) return head + '<div class="page"><div class="empty"><strong>No leads yet</strong>Numbers appear here as soon as people fill in your landing pages.</div></div>';
    var statusOrder = (D().statuses || []);
    return head + '<div class="page">' +
      '<div class="kpis">' +
      '<div class="kpi dark"><b>' + k.total + '</b><span>Leads</span></div>' +
      (scope === 'team' ? '<div class="kpi"><b>' + views.toLocaleString() + '</b><span>People who opened the page · ' + pct(k.total, views) + ' became leads</span></div>' : '') +
      '<div class="kpi"><b>' + k.newl + '</b><span>New · ' + share(k.newl) + '</span></div>' +
      '<div class="kpi"><b>' + k.prog + '</b><span>In progress</span></div>' +
      '<div class="kpi won"><b>' + k.won + '</b><span>Booked · ' + pct(k.won, n) + '</span></div>' +
      '<div class="kpi lost"><b>' + k.lost + '</b><span>Cancelled / no show / not interested</span></div>' +
      '<div class="kpi ret"><b>' + k.ret + '</b><span>Returning people</span></div></div>' +
      (dayKeys.length ? '<section class="box"><div class="row-between"><h2 class="lbl" style="font-size:13px">Leads per day</h2><span class="hint">Average ' + avg + ' a day</span></div><div class="scroll-x"><div class="days">' + dayKeys.map(function (d) { return '<div class="day"><b>' + byDay[d] + '</b><i style="height:' + Math.max(3, Math.round(byDay[d] / maxD * 115)) + 'px"></i><span>' + h(shortDate(d)) + '</span></div>'; }).join('') + '</div></div></section>' : '') +
      '<div class="dash-grid" style="display:grid;gap:12px">' +
      '<section class="box"><h2 class="lbl" style="font-size:13px">Pipeline by status</h2>' + bars(group(function (l) { return l.status; }, 0, statusOrder), colorFor) + '</section>' +
      '<section class="box"><h2 class="lbl" style="font-size:13px">Where leads came from</h2>' + bars(group(srcLabel, 8), function (s) { return { Instagram: '#9B2242', Facebook: '#1877F2', Google: '#06937E', 'QR code': '#14171F', WhatsApp: '#128C4B' }[s] || '#686B8C'; }) + '</section>' +
      '<section class="box"><h2 class="lbl" style="font-size:13px">Number of guests</h2>' + bars(group(function (l) { return paxShow(l.pax); }, 0, paxOrder), '#007293') + '</section>' +
      '</div>' +
      (scope === 'team' && pages.length ? '<section class="box"><h2 class="lbl" style="font-size:13px">Landing pages</h2><div class="scroll-x"><table class="tbl" style="min-width:520px"><thead><tr><th>Page</th><th class="num">People</th><th class="num">Leads</th><th class="num">People → lead</th><th class="num">Booked</th><th class="num">Lead → booked</th></tr></thead><tbody>' + pageRows + '</tbody></table></div></section>' : '') +
      (scope === 'team' && teamTable ? '<section class="box"><h2 class="lbl" style="font-size:13px">Team performance</h2><div class="scroll-x"><table class="tbl" style="min-width:480px"><thead><tr><th>Team member</th><th class="num">Leads</th><th class="num">New</th><th class="num">In progress</th><th class="num">Booked</th><th class="num">Lost</th></tr></thead><tbody>' + teamTable + '</tbody></table></div></section>' : '') +
      '</div>';
  }

  // ── Profile ──
  function profileView() {
    var me = D().me, standalone = isStandalone();
    var perm = ('Notification' in window) ? Notification.permission : 'unsupported';
    var pushOn = !!pushAppId();
    return '<header class="page-head"><div><h1>Profile</h1><p>' + h(me.name) + ' · ' + (isAdmin() ? 'Admin' : h(me.team || 'Team member')) + '</p></div>' + av(me.name, 48) + '</header>' +
      '<div class="page" style="max-width:640px">' +
      '<section class="box"><div class="lbl">Your photo</div><div style="display:flex;align-items:center;gap:14px">' + av(me.name, 64) +
      '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-start"><button class="btn btn-blue" style="height:40px;padding:0 16px" data-act="pickPhoto" data-user="' + h(me.name) + '">' + (photoUrl(userBy(me.name)) ? 'Change photo' : 'Upload photo') + '</button>' +
      (photoUrl(userBy(me.name)) ? '<button class="linkish" style="font-size:13px;color:var(--red)" data-act="removePhoto" data-user="' + h(me.name) + '">Remove photo</button>' : '<span class="hint">Shows next to your leads for the team.</span>') + '</div></div></section>' +
      '<section class="box"><div class="lbl">Notifications</div>' +
      (!pushOn ? '<p class="hint" style="margin:0">Push notifications aren’t switched on for this app yet (admin: add the OneSignal App ID).</p>' :
        perm === 'granted' ? '<p style="margin:0;font-size:14px">On. You’ll hear about new leads, your 10 AM summary and follow-up reminders.</p>' :
        (isIOS() && !standalone ? '<p style="margin:0;font-size:14px">On iPhone, add the app to your Home Screen first (below), then open it from there and turn notifications on.</p>' :
          '<button class="btn btn-blue" data-act="enablePush">' + I.bell + 'Turn on notifications</button>')) + '</section>' +
      '<section class="box"><div class="lbl">Install the app</div>' + installHtml(true) + '</section>' +
      '<section class="box"><div class="lbl">Passcode</div><button class="btn btn-line" data-act="changePinForm">Change my passcode</button></section>' +
      '<button class="btn btn-line btn-big" data-act="signOut">Sign out</button>' +
      '<p class="hint" style="text-align:center">' + (DEMO ? 'Demo mode · ' : '') + 'Data from the shared leads sheet · last synced ' + (D().serverTime ? timeStr(new Date(D().serverTime)) : '—') + '</p></div>';
  }
  function changePinHtml() {
    var f = S.sheet;
    return '<div class="box"><label class="lbl" for="cp-old">Current passcode</label><input id="cp-old" class="inp" inputmode="numeric" maxlength="4" type="password" data-form="old" value="' + h(f.old || '') + '">' +
      '<label class="lbl" for="cp-new">New passcode (4 digits)</label><input id="cp-new" class="inp" inputmode="numeric" maxlength="4" type="password" data-form="new" value="' + h(f['new'] || '') + '"></div>';
  }

  // ── Sheets (mobile lead detail, page editor, passcode) ──
  function sheetHtml() {
    var s = S.sheet, title = '', body = '', act = '', label = 'Save';
    if (s.type === 'lead') {
      var l = findLead(s.id); if (!l) { S.sheet = null; return ''; }
      title = 'Lead'; body = detailInner(l);
    } else if (s.type === 'pageEdit') {
      title = s.isNew ? 'New landing page' : 'Edit page'; body = pageFormHtml(); act = 'savePage'; label = s.isNew ? 'Create' : 'Save';
    } else if (s.type === 'pin') {
      title = 'Passcode'; body = changePinHtml(); act = 'savePin';
    }
    var wrapStyle = isDesktop() ? ' style="inset:auto;top:0;right:0;bottom:0;width:' + (s.type === 'pageEdit' ? 'min(1080px, calc(100vw - 120px))' : '440px') + ';z-index:70;box-shadow:-10px 0 40px rgba(0,17,55,.18)"' : '';
    return (isDesktop() ? '<div class="overlay" style="z-index:65" data-act="closeSheet"></div>' : '') +
      '<div class="sheet-wrap' + (s.fresh ? ' anim' : '') + '" role="dialog" aria-modal="true" aria-label="' + h(title) + '"' + wrapStyle + '><div class="sheet-head">' +
      '<button class="nav-txt" data-act="closeSheet">' + (s.type === 'lead' ? 'Done' : 'Cancel') + '</button><span class="title">' + h(title) + '</span>' +
      (act ? '<button class="nav-txt strong" data-act="' + act + '"' + (S.saving ? ' disabled' : '') + '>' + (S.saving ? 'Saving…' : label) + '</button>' : '<span></span>') + '</div>' +
      '<div class="sheet-body">' + body + '</div></div>';
  }

  // ───────── Login ─────────
  var QUOTES = [
    'Every booking starts with a single call.',
    'The fastest reply usually wins the booking.',
    'Today’s form is next month’s celebration.',
    'A good page brings the lead. A good call brings the booking.',
    'Call within the hour – that’s when they’re still excited.'
  ];
  function renderLogin() {
    var L = S.login, names = L.names;
    var me = names ? names.filter(function (n) { return n.name === L.name; })[0] : null;
    var first = L.name ? L.name.split(' ')[0] : '';
    var title = !L.name ? 'Welcome' : (L.stage === 'enter' ? 'Welcome back, ' + first : 'Hello, ' + first);
    if (S.quoteIdx == null) S.quoteIdx = Math.floor(Math.random() * QUOTES.length);
    APP.innerHTML = '<div class="login">' +
      (DEMO ? '<div class="demo-flag">Demo mode – any passcode works</div>' : '') +
      '<header class="hero"><div class="logo-tile"><img src="icons/logo.png" alt=""></div><h1>' + h(APP_NAME) + '</h1><p>' + h(C.SUBTITLE || '') + '</p></header>' +
      '<section class="auth-card">' +
      (names == null || (!names.length && !L.msg) ? '<div class="loading" style="min-height:120px"><div class="spin"></div>Loading team…</div>' :
        '<h2>' + h(title) + '</h2><p class="auth-quote">“' + h(QUOTES[S.quoteIdx]) + '”</p>' +
        '<div><label class="lbl" for="who" style="display:block;margin-bottom:6px">Your name</label><select id="who" class="select-ios" data-change="loginName">' +
        '<option value="">Choose your name</option>' +
        names.map(function (n) { return '<option value="' + h(n.name) + '"' + (n.name === L.name ? ' selected' : '') + '>' + h(n.name) + (n.admin ? ' (Admin)' : '') + '</option>'; }).join('') + '</select></div>' +
        (L.name ? '<p class="auth-label" id="pin-label">' + h(pinPrompt()) + '</p>' +
          '<div class="pin-wrap" id="pin-wrap">' + [0, 1, 2, 3].map(function (i) { return '<div class="pin-box" aria-hidden="true"></div>'; }).join('') +
          '<input id="pin" class="pin-input" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="4-digit passcode"' + (L.busy ? ' disabled' : '') + '></div>' +
          '<div class="pin-msg ' + (L.err ? 'err' : 'ok') + '" id="pin-msg" role="status">' + h(L.msg) + '</div>' +
          '<p class="hint" style="text-align:center">' + (me && !me.hasPin ? 'First time? Choose any 4 digits you’ll remember.' : 'Forgot it? Ask ' + h(findAdminName() || 'your admin') + ' to reset it.') + '</p>' : '')) +
      '</section>' +
      '<div class="auth-foot">' + installHtml(false) + '</div></div>';
    paintPin();
  }
  function pinPrompt() { var L = S.login; return L.stage === 'create' ? 'Create your 4-digit passcode' : (L.stage === 'confirm' ? 'Enter it once more to confirm' : 'Enter your passcode'); }
  function paintPin(err) {
    var boxes = document.querySelectorAll('.pin-box'), L = S.login, inp = document.getElementById('pin');
    if (!boxes.length) return;
    var focused = inp && document.activeElement === inp;
    for (var i = 0; i < 4; i++) {
      boxes[i].className = 'pin-box' + (i < L.pin.length ? ' on' : '') + (focused && i === L.pin.length ? ' cur' : '') + (err ? ' err' : '');
      boxes[i].textContent = i < L.pin.length ? '•' : '';
    }
    var lab = document.getElementById('pin-label'); if (lab) lab.textContent = pinPrompt();
    var msg = document.getElementById('pin-msg'); if (msg) { msg.textContent = L.msg; msg.className = 'pin-msg ' + (L.err ? 'err' : 'ok'); }
    if (inp) inp.value = L.pin;
  }
  // the team list is kept on the phone, so the sign-in screen shows instantly; it refreshes quietly behind
  function applyNames(list) {
    var L = S.login; L.names = list;
    var me = list.filter(function (n) { return n.name === L.name; })[0];
    if (!me) L.name = '';
    else if (!L.first && !L.pin) L.stage = me.hasPin ? 'enter' : 'create';
  }
  function loadNames() {
    var cached = ls('names');
    if (cached && cached.length && !S.login.names) { applyNames(cached); renderLogin(); }
    api('names').then(function (r) {
      ls('names', r.names);
      var L = S.login, typing = L.pin || L.busy || L.first || (document.activeElement && document.activeElement.id === 'pin');
      var changed = JSON.stringify(r.names) !== JSON.stringify(L.names);
      if (typing) { L.names = r.names; return; }
      applyNames(r.names); if (changed && !S.token) renderLogin();
    }).catch(function (e) { if (S.login.names && S.login.names.length) return; S.login.names = []; S.login.msg = e.message; S.login.err = true; renderLogin(); toast(e.message, true); });
  }
  function pinInput(val) {
    var L = S.login; if (L.busy) return;
    L.pin = String(val || '').replace(/\D/g, '').slice(0, 4); L.msg = ''; L.err = false; paintPin();
    if (L.pin.length < 4) return;
    var pin = L.pin;
    if (L.stage === 'create') { L.first = pin; L.pin = ''; L.stage = 'confirm'; setTimeout(function () { paintPin(); }, 150); return; }
    L.busy = true; L.msg = 'Signing in…'; L.err = false; paintPin();
    var call = L.stage === 'confirm'
      ? (pin === L.first ? api('setPin', { name: L.name, pin: pin }) : Promise.reject(new Error('Passcodes didn’t match. Try again.')))
      : api('login', { name: L.name, pin: pin });
    call.then(function (r) {
      L.busy = false;
      if (r.needsPin) { L.stage = 'create'; L.pin = ''; L.msg = 'Set up your passcode first'; L.err = false; return paintPin(); }
      S.token = r.token; ls('token', r.token); ls('lastName', L.name);
      L.pin = ''; L.msg = 'Welcome, ' + L.name.split(' ')[0]; L.err = false; paintPin();
      var inp = document.getElementById('pin'); if (inp) inp.blur();
      if (r.data) gotData(r.data, false, 0); else loadData();   // sign-in already carries the leads
    }).catch(function (e) {
      L.busy = false; L.pin = ''; L.err = true; L.msg = e.message;
      if (L.stage === 'confirm') { L.stage = 'create'; L.first = ''; }
      paintPin(true);
      if (navigator.vibrate) try { navigator.vibrate(80); } catch (x) {}
    });
  }

  // ───────── data loading ─────────
  function loadData(silent) {
    if (!silent && !D()) APP.innerHTML = '<div class="loading"><div class="spin"></div>Loading your leads…</div>';
    var askedAt = Date.now();
    return api('data').then(function (r) { gotData(r, silent, askedAt); return true; }).catch(function (e) {
      if (!S.token) return false;
      if (!D()) APP.innerHTML = '<div class="loading" style="flex-direction:column;text-align:center;padding:24px"><strong style="color:var(--blue)">Couldn’t load your leads</strong><span>' + h(e.message) + '</span><button class="btn btn-blue" style="padding:0 18px;margin-top:10px" data-act="retry">Try again</button></div>';
      else if (!silent) toast(e.message, true);
      return false;
    });
  }
  function gotData(r, silent, askedAt) {
    var first = !D();
    delete r.ok;
    // keep anything changed on this phone after the request went out
    if (D() && askedAt) r.leads = r.leads.map(function (l) { return (S.touched[l.id] || 0) > askedAt ? (findLead(l.id) || l) : l; });
    S.data = r;
    cacheData();
    if (S.page && !pageBy(S.page)) S.page = '';
    if (!silent || first) render(); else softRender();
    if (first) { afterHoursCheck(); initPush(); handleHash(); }
  }
  function cacheData() { try { ls('cache', { at: Date.now(), data: D() }); } catch (e) {} }
  // background refresh: never re-render under someone's finger
  function softRender() {
    var active = document.activeElement;
    var typing = active && (active.tagName === 'TEXTAREA' || (active.tagName === 'INPUT' && active.type !== 'search') || active.tagName === 'SELECT');
    if ((S.sheet && (!isDesktop() || S.sheet.type === 'pageEdit')) || typing || S.pending) { S.dirty = true; return; }
    var id = active && active.id, sel = active && active.selectionStart;
    rerenderKeepScroll();
    if (id) { var el = document.getElementById(id); if (el) { el.focus(); try { el.setSelectionRange(sel, sel); } catch (e) {} } }
  }
  function signOut(silent) {
    if (S.token && !silent) api('logout').catch(function () {});
    S.token = null; S.data = null; ls('token', null); ls('cache', null);
    S.sheet = null; S.selId = null; S.view = 'leads'; S.page = ''; S.person = null; S.statusF = '';
    S.login.pin = ''; S.login.msg = ''; S.login.names = null;
    renderLogin(); loadNames();
    try { if (window.OneSignal && window.OneSignal.logout) window.OneSignal.logout(); } catch (e) {}
  }
  function handleHash() {
    var m = location.hash.match(/lead=([\w-]+)/);
    if (m && findLead(m[1])) { S.view = 'leads'; openLead(m[1]); history.replaceState(null, '', location.pathname + location.search); }
  }

  // ───────── saving ─────────
  // Save one change straight away. The screen updates first; the sheet follows a moment later.
  function saveLead(id, patch, okMsg) {
    var l = findLead(id); if (!l) return;
    var before = JSON.parse(JSON.stringify(l)), me = D().me.name;
    if (patch.status !== undefined) l.status = patch.status;
    if (patch.followUp !== undefined) l.followUp = patch.followUp;
    if (patch.assigned !== undefined) l.assigned = patch.assigned;
    if (patch.comment) { var d = new Date(); l.comments = (l.comments ? l.comments + ' || ' : '') + pad(d.getDate()) + '-' + MON[d.getMonth()] + ' (' + me + '): ' + patch.comment; }
    var v = l._v = (l._v || 0) + 1;
    S.touched[id] = Date.now(); S.pending = (S.pending || 0) + 1;
    patchLead(l);
    var body = { id: id }; Object.keys(patch).forEach(function (k) { body[k] = patch[k]; });
    S.saveQ = (S.saveQ || Promise.resolve()).then(function () {
      return api('update', body).then(function (r) {
        if (r.lead && l._v === v) { var ret = l.returning; Object.keys(r.lead).forEach(function (k) { l[k] = r.lead[k]; }); l.returning = r.lead.returning || ret; patchLead(l); }
        S.touched[id] = Date.now(); cacheData(); toast(okMsg || 'Saved');
      }).catch(function (e) {
        Object.keys(before).forEach(function (k) { l[k] = before[k]; }); patchLead(l, true); toast(e.message, true);
      }).then(function () { S.pending--; });
    });
  }
  // update just the parts of the screen that show this lead (no page refresh)
  function patchLead(l, full) {
    var box = document.getElementById('detail-box');
    if (box && box.dataset.id === l.id) {
      if (full) { box.outerHTML = detailInner(l); }
      else {
        var hd = document.getElementById('d-head'); if (hd) hd.innerHTML = headHtml(l);
        var hi = document.getElementById('d-hist'); if (hi) hi.innerHTML = histHtml(l);
        var fu = document.getElementById('d-fu'); if (fu && document.activeElement !== document.getElementById('ed-fu')) fu.innerHTML = fuHtml(l);
        var a = document.getElementById('d-av'); if (a) a.innerHTML = av(l.assigned, 40);
        var st = document.getElementById('ed-status'); if (st && st.value !== l.status) st.value = l.status;
        var as = document.getElementById('ed-assigned'); if (as && as.value !== (l.assigned || '')) as.value = l.assigned || '';
      }
    }
    var card = document.getElementById('lc-' + l.id); if (card) card.outerHTML = leadCard(l);
    var row = document.getElementById('lr-' + l.id); if (row) row.outerHTML = leadRow(l);
    var hero = document.getElementById('stat-hero'); if (hero) hero.outerHTML = statHero(counts(scopedLeads()));
  }
  // ───────── photos: picked on the device, cropped square and shrunk before upload ─────────
  function pickPhoto(name) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function () {
      var f = inp.files && inp.files[0]; if (!f) return;
      var url = URL.createObjectURL(f), img = new Image();
      img.onload = function () {
        var S2 = 160, c = document.createElement('canvas'); c.width = c.height = S2;
        var side = Math.min(img.naturalWidth, img.naturalHeight);
        var ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S2, S2);
        ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, S2, S2);
        URL.revokeObjectURL(url);
        var q = 0.85, data = c.toDataURL('image/jpeg', q);
        while (data.length > 40000 && q > 0.4) { q -= 0.1; data = c.toDataURL('image/jpeg', q); }
        savePhoto(name, data);
      };
      img.onerror = function () { toast('That file isn’t a photo we can read', true); };
      img.src = url;
    };
    inp.click();
  }
  function savePhoto(name, data) {
    var u = userBy(name); if (!u) return;
    var prev = u.photo; u.photo = data; rerenderKeepScroll(); toast(data ? 'Uploading photo…' : 'Removing photo…');
    api('photoSave', { name: name, photo: data }).then(function () { cacheData(); toast(data ? 'Photo saved' : 'Photo removed'); })
      .catch(function (e) { u.photo = prev; rerenderKeepScroll(); toast(e.message, true); });
  }

  // ───────── push notifications (OneSignal) ─────────
  function pushAppId() { return C.ONESIGNAL_APP_ID || (D() && D().oneSignalAppId) || ''; }
  var pushStarted = false;
  function initPush() {
    var id = pushAppId(); if (!id || pushStarted || DEMO) return;
    if (!('serviceWorker' in navigator) || !('Notification' in window)) return;
    pushStarted = true;
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    var s = document.createElement('script'); s.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js'; s.defer = true; document.head.appendChild(s);
    window.OneSignalDeferred.push(function (OneSignal) {
      return OneSignal.init({
        appId: id,
        serviceWorkerPath: BASE.replace(/^\//, '') + 'OneSignalSDKWorker.js',
        serviceWorkerParam: { scope: BASE + 'onesignal/' },
        notifyButton: { enable: false }, allowLocalhostAsSecureOrigin: true,
        welcomeNotification: { title: APP_NAME, message: 'Notifications are on. You’ll hear about new leads, reminders and your 10 AM summary.' }
      }).then(function () { return OneSignal.login(D().me.extId); }).then(function () { if (S.view === 'leads') softRender(); });
    });
  }
  function enablePush() {
    if (!pushAppId()) return toast('Notifications are not set up yet', true);
    if (isIOS() && !isStandalone()) return toast('On iPhone, add the app to your Home Screen first', true);
    initPush();
    window.OneSignalDeferred.push(function (OneSignal) {
      return OneSignal.Notifications.requestPermission().then(function () {
        var p = Notification.permission; toast(p === 'granted' ? 'Notifications are on' : 'Notifications were blocked – allow them in your browser settings', p !== 'granted'); render();
      });
    });
  }
  function pushBell() {
    if (!pushAppId() || !('Notification' in window) || Notification.permission === 'granted') return '';
    return '<button class="icon-btn" data-act="enablePush" aria-label="Turn on notifications">' + I.bell + '</button>';
  }
  function pushBanner() {
    if (!pushAppId() || !('Notification' in window) || Notification.permission !== 'default' || ls('pushDismissed')) return '';
    return '<div class="box" style="flex-direction:row;align-items:center;gap:12px;border:1.5px solid var(--blue)"><span style="color:var(--blue)">' + I.bell + '</span><p style="margin:0;flex:1;font-size:14px">Turn on notifications to hear about new leads and your reminders.</p><button class="btn btn-blue" style="padding:0 12px;height:38px" data-act="enablePush">Turn on</button><button class="linkish" data-act="dismissPush" aria-label="Not now">Later</button></div>';
  }

  // ───────── install ─────────
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function installHtml(light) {
    if (isStandalone()) return light ? '<p style="margin:0;font-size:14px">Installed – you’re using the app.</p>' : '';
    var text, btn = '';
    if (deferredInstall) { text = 'Install ' + APP_NAME + ' on this device for one-tap access.'; btn = '<button class="' + (light ? 'btn btn-blue' : 'btn-light') + '" style="padding:0 14px;height:40px" data-act="install">Install app</button>'; }
    else if (isIOS()) text = 'To install on iPhone: tap the Share button in Safari, then “Add to Home Screen”.';
    else text = 'To install: open your browser menu and choose “Install app” or “Add to Home screen”.';
    if (light) return '<p style="margin:0;font-size:14px;line-height:1.45">' + text + '</p>' + btn;
    return '<div class="install-card"><img src="icons/icon-192.png" alt="" width="40" height="40" style="border-radius:10px"><p>' + text + '</p>' + btn + '</div>';
  }

  // ───────── after-hours message ─────────
  var AH = {
    late: [
      ['You really are a hard worker', 'It’s past 7 PM and you’re still chasing leads. They’ll be here tomorrow – take a breath and enjoy your evening.'],
      ['Rest is part of selling', 'Great closers know when to switch off. Set a reminder for tomorrow and log off with a clear head.'],
      ['Even weddings need a pause', 'Between the dances there’s always a breather. Take yours now – the next big booking can wait till morning.'],
      ['Deep breath in… and out', 'You’re working outside your hours. Two calm minutes now will make tomorrow’s calls even better.'],
      ['The night shift is optional', 'Your leads appreciate the dedication, but your family and your sofa miss you more.'],
      ['Clock-out reminder', 'Quick check, then close the app. Tomorrow’s 10 AM summary will have everything lined up for you.']
    ],
    early: [
      ['Early bird, meet coffee', 'Up before 8 AM and already checking leads? Grab a coffee first – the best calls happen when you feel fresh.'],
      ['The sun’s barely up', 'Your dedication is impressive. Have breakfast, stretch, and your leads will be waiting at 8.'],
      ['Morning, superstar', 'Nobody expects you at your desk yet. Take a few slow breaths and ease into the day.']
    ],
    weekend: [
      ['It’s the weekend', 'Your dedication is noted. Reply only if it truly can’t wait, then go and do something just for you.'],
      ['Weekend mode: on', 'Leads don’t get lonely in two days. Recharge – Monday-you will thank weekend-you.'],
      ['Day off, remember?', 'A quick peek is fine, but don’t forget to catch your breath and enjoy the break.']
    ]
  };
  function afterHoursCheck(force) {
    if (!force) return;   // Lead Studio: F&B bookings come in any time, so no after-hours message
    var now = new Date(), hr = now.getHours(), day = now.getDay();
    var start = C.WORK_START_HOUR == null ? 8 : C.WORK_START_HOUR, end = C.WORK_END_HOUR == null ? 19 : C.WORK_END_HOUR;
    var weekend = (C.WEEKEND_DAYS || [6, 0]).indexOf(day) >= 0;
    var kind = weekend ? 'weekend' : (hr < start ? 'early' : (hr >= end ? 'late' : ''));
    if (!kind && !force) return;
    try { if (!force && sessionStorage.getItem('lstudio.ah')) return; sessionStorage.setItem('lstudio.ah', '1'); } catch (e) {}
    S.ahKind = kind || 'late';
    var last = ls('ahLast') || '';
    var pool = AH[S.ahKind], i = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && pool[i][0] === last) i = (i + 1) % pool.length;
    S.ahIdx = i; showAH();
  }
  function showAH() {
    var pool = AH[S.ahKind], m = pool[S.ahIdx % pool.length]; ls('ahLast', m[0]);
    var now = new Date();
    var old = document.getElementById('ah'); if (old) old.remove();
    var el = document.createElement('div'); el.id = 'ah'; el.className = 'overlay';
    el.innerHTML = '<div class="dialog" role="dialog" aria-modal="true" aria-labelledby="ah-t"><div class="dialog-top"><div class="moon">' + (S.ahKind === 'early' ? I.sun : I.moon) + '</div>' +
      '<span style="font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)">' + DOW[now.getDay()] + ' · ' + timeStr(now) + '</span><h2 id="ah-t">' + h(m[0]) + '</h2></div>' +
      '<div class="dialog-body"><p>' + h(m[1]) + '</p><div class="dialog-actions"><button class="strong" data-act="ahClose">Got it – I’ll be quick</button></div></div></div>';
    document.body.appendChild(el);
  }

  // ───────── toast ─────────
  var toastTimer;
  function toast(msg, err) {
    var t = document.getElementById('toast'); if (t) t.remove();
    t = document.createElement('div'); t.id = 'toast'; t.className = 'toast' + (err ? ' err' : ''); t.setAttribute('role', 'status'); t.textContent = msg;
    document.body.appendChild(t); clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.remove(); }, err ? 4500 : 2600);
  }

  // ───────── events ─────────
  var ACT = {
    nav: function (el) { S.view = el.dataset.v; S.sheet = null; window.scrollTo(0, 0); render(); },
    filter: function (el) { S.filter = S.filter === el.dataset.v ? 'all' : el.dataset.v; S.statusF = ''; render(); },
    pickPhoto: function (el) { pickPhoto(el.dataset.user); },
    removePhoto: function (el) { if (confirm('Remove this photo?')) savePhoto(el.dataset.user, ''); },
    backLive: function () { S.page = ''; S.selId = null; window.scrollTo(0, 0); render(); },
    addComment: function () {
      var t = document.getElementById('ed-comment'), text = (t ? t.value : (S.edit && S.edit.comment) || '').trim();
      if (!text) { toast('Type a comment first', true); if (t) t.focus(); return; }
      if (S.edit) S.edit.comment = ''; if (t) { t.value = ''; t.blur(); }
      saveLead(S.edit ? S.edit.id : S.selId, { comment: text }, 'Added to history');
    },
    open: function (el) { openLead(el.dataset.id); },
    closeSheet: function () {
      var y = window.scrollY; S.sheet = null; if (!isDesktop()) S.selId = null;
      S.dirty = false; render(); window.scrollTo(0, y);
    },
    preset: function (el) {
      var d = new Date(), v = el.dataset.v, id = S.edit && S.edit.id; if (!id) return;
      if (v === 'clear') return saveLead(id, { followUp: '' }, 'Reminder cleared');
      if (v === 'tomorrow') d.setDate(d.getDate() + 1);
      if (v === '2d') d.setDate(d.getDate() + 2);
      if (v === 'week') d.setDate(d.getDate() + 7);
      d.setHours(10, 0, 0, 0);
      saveLead(id, { followUp: d.toISOString() }, 'Reminder set for ' + fuLabel(d.toISOString()));
    },
    viewPage: function (el) { S.page = el.dataset.v; S.view = 'leads'; S.filter = 'all'; S.statusF = ''; S.person = ''; S.selId = null; window.scrollTo(0, 0); render(); },
    pageForm: function (el) { pageForm(el.dataset.v || ''); },
    savePage: savePage,
    pfStatus: function (el) { S.sheet.f.status = el.dataset.v; rerenderKeepScroll(); },
    pfEmail: function (el) { S.sheet.f.emailMode = el.dataset.v; rerenderKeepScroll(); },
    pfColor: function (el) { S.sheet.f.color = el.dataset.v; rerenderKeepScroll(); },
    pfMember: function (el) { var m = S.sheet.members, n = el.dataset.v, i = m.indexOf(n); if (i >= 0) m.splice(i, 1); else m.push(n); rerenderKeepScroll(); },
    pfUpload: function (el) { pickImage(el.dataset.v); },
    pfClearImg: function (el) { S.sheet.f[el.dataset.v] = ''; rerenderKeepScroll(); },
    pfTab: function (el) { S.sheet.tab = el.dataset.v; render(); var b = document.querySelector('.sheet-body'); if (b) b.scrollTop = 0; },
    copyLink: function (el) { copyText(pageUrl(el.dataset.v)).then(function () { toast('Link copied'); }); },
    sharePage: function (el) {
      var p = pageBy(el.dataset.v), url = pageUrl(el.dataset.v);
      if (navigator.share) navigator.share({ title: p ? p.headline || p.name : '', url: url }).catch(function () {});
      else copyText(url).then(function () { toast('Link copied – paste it in your ad or message'); });
    },
    qrPage: function (el) { showQr(el.dataset.v); },
    qrClose: function (el, e) { if (el.id === 'qr' && e && e.target !== el) return; var q = document.getElementById('qr'); if (q) q.remove(); },
    toggleAccess: function (el) {
      var u = D().users.filter(function (x) { return x.name === el.dataset.user; })[0]; if (!u) return;
      var list = (u.pages || []).slice(), c = el.dataset.v, i = list.indexOf(c);
      if (i >= 0) list.splice(i, 1); else list.push(c);
      var prev = u.pages; u.pages = list; rerenderKeepScroll();
      api('access', { name: u.name, pages: list }).then(function () { toast(u.name.split(' ')[0] + (i >= 0 ? ' removed from ' : ' can now see ') + pageName(c)); })
        .catch(function (e) { u.pages = prev; rerenderKeepScroll(); toast(e.message, true); });
    },
    toggleActive: function (el) {
      var u = D().users.filter(function (x) { return x.name === el.dataset.v; })[0]; if (!u) return;
      if (u.active && !confirm('Switch off ' + u.name + '? They won’t be able to sign in.')) return;
      api('userSave', { name: u.name, active: !u.active }).then(function () { u.active = !u.active; rerenderKeepScroll(); toast(u.name + (u.active ? ' switched on' : ' switched off')); }).catch(function (e) { toast(e.message, true); });
    },
    resetPin: function (el) {
      var n = el.dataset.v; if (!confirm('Reset ' + n + '’s passcode? They’ll create a new one next time they sign in.')) return;
      api('resetPin', { name: n }).then(function () { toast(n + ' can now set a new passcode'); loadData(true); }).catch(function (e) { toast(e.message, true); });
    },
    addUser: function () {
      var name = (document.getElementById('nu-name').value || '').trim(); if (!name) return toast('Type a name first', true);
      if (D().users.some(function (u) { return u.name.toLowerCase() === name.toLowerCase(); })) return toast(name + ' is already on the list', true);
      api('userSave', { name: name, team: document.getElementById('nu-team').value.trim(), email: document.getElementById('nu-email').value.trim(), pages: [] })
        .then(function () { toast(name + ' added – now tick their pages'); return loadData(true); }).then(render).catch(function (e) { toast(e.message, true); });
    },
    dashScope: function (el) { S.dashScope = el.dataset.v; render(); },
    enablePush: enablePush,
    dismissPush: function () { ls('pushDismissed', true); render(); },
    install: function () {
      if (!deferredInstall) return;
      deferredInstall.prompt();
      deferredInstall.userChoice.then(function () { deferredInstall = null; S.data ? render() : renderLogin(); });
    },
    changePinForm: function () { S.sheet = { type: 'pin', fresh: true }; render(); },
    savePin: function () {
      var f = S.sheet;
      if (!/^\d{4}$/.test(f['new'] || '')) return toast('New passcode must be 4 digits', true);
      api('changePin', { oldPin: f.old, newPin: f['new'] }).then(function () { S.sheet = null; render(); toast('Passcode changed'); }).catch(function (e) { toast(e.message, true); });
    },
    signOut: function () { if (confirm('Sign out of ' + APP_NAME + '?')) signOut(); },
    forgot: function () { toast('Ask ' + (findAdminName() || 'your admin') + ' to reset your passcode in Team & access.'); },
    retry: function () { loadData(); },
    ahClose: function () { var e = document.getElementById('ah'); if (e) e.remove(); },
    ahNext: function () { S.ahIdx++; showAH(); }
  };
  function findAdminName() { var n = (S.login.names || []).filter(function (x) { return x.admin; })[0]; return n && n.name; }
  function rerenderKeepScroll() {
    var y = window.scrollY, sb = document.querySelector('.sheet-body'), sy = sb ? sb.scrollTop : 0, dc = document.querySelector('.detail-col'), dy = dc ? dc.scrollTop : 0;
    render(); window.scrollTo(0, y);
    var sb2 = document.querySelector('.sheet-body'); if (sb2) sb2.scrollTop = sy;
    var dc2 = document.querySelector('.detail-col'); if (dc2) dc2.scrollTop = dy;
  }

  document.addEventListener('click', function (e) {
    // pressing Call moves a new lead to Contacted (the phone app still opens)
    var cl = e.target.closest('[data-call]');
    if (cl) { var cLead = findLead(cl.getAttribute('data-call')); if (cLead && /^New/.test(cLead.status)) setTimeout(function () { saveLead(cLead.id, { status: 'Contacted' }, 'Marked Contacted'); }, 0); }
    var stop = e.target.closest('[data-stop]'); if (stop) return;
    var el = e.target.closest('[data-act]'); if (!el) return;
    var fn = ACT[el.dataset.act]; if (!fn) return;
    if (el.tagName === 'A') e.preventDefault();
    fn(el, e);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-act="open"]')) { openLead(e.target.dataset.id); return; }
    if (e.key === 'Escape') { var ah = document.getElementById('ah') || document.getElementById('qr'); if (ah) ah.remove(); else if (S.sheet && S.sheet.type !== 'pageEdit') { S.sheet = null; render(); } }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'pin') { pinInput(t.value); return; }
    if (t.dataset.input === 'q') {
      S.q = t.value; var pos = t.selectionStart; render();
      var n = document.querySelector('[data-input="q"]'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (er) {} }
    } else if (t.dataset.edit === 'comment' && S.edit) { S.edit.comment = t.value; }
    else if (t.dataset.pf && S.sheet && S.sheet.f) { pfInput(t); }
    else if (t.dataset.form && S.sheet) { S.sheet[t.dataset.form] = t.type === 'checkbox' ? t.checked : t.value; }
  });
  document.addEventListener('change', function (e) {
    var t = e.target, c = t.dataset.change;
    if (t.dataset.edit && S.edit) {
      var id = S.edit.id, f = t.dataset.edit;
      if (f === 'status') saveLead(id, { status: t.value }, 'Status: ' + t.value);
      else if (f === 'assigned') saveLead(id, { assigned: t.value }, t.value ? 'Assigned to ' + t.value.split(' ')[0] : 'Unassigned');
      else if (f === 'followUp') saveLead(id, { followUp: t.value ? new Date(t.value).toISOString() : '' }, t.value ? 'Reminder set for ' + fuLabel(new Date(t.value).toISOString()) : 'Reminder cleared');
      return;
    }
    if (t.dataset.form && S.sheet) { S.sheet[t.dataset.form] = t.type === 'checkbox' ? t.checked : t.value; return; }
    if (t.dataset.pf && S.sheet && S.sheet.f) { pfInput(t); if (t.type === 'color' || t.type === 'checkbox' || t.tagName === 'SELECT') rerenderKeepScroll(); return; }
    if (t.dataset.userfield) {
      var u = D().users.filter(function (x) { return x.name === t.dataset.user; })[0]; if (!u) return;
      var f = t.dataset.userfield, val = t.value.trim();
      if (f === 'email' && val && !validEmail(val)) return toast('That email doesn’t look right', true);
      if (f === 'photo' && val && !/^https?:\/\//.test(val)) return toast('Paste a full link starting with https://', true);
      var body = { name: u.name }; body[f] = val;
      api('userSave', body).then(function () { u[f] = val; toast('Saved'); }).catch(function (er) { toast(er.message, true); });
      return;
    }
    if (c === 'dashPage') { S.dashPage = t.value; render(); }
    else if (c === 'pageF') { S.page = t.value; S.selId = null; render(); }
    else if (c === 'person') { S.person = t.value; S.selId = null; window.scrollTo(0, 0); render(); }
    else if (c === 'statusF') { S.statusF = t.value; S.filter = 'all'; render(); }
    else if (c === 'loginName') {
      var L = S.login; L.name = t.value; L.pin = ''; L.msg = ''; L.err = false; L.first = '';
      var n = (L.names || []).filter(function (x) { return x.name === L.name; })[0];
      L.stage = n && !n.hasPin ? 'create' : 'enter'; renderLogin();
      var p = document.getElementById('pin'); if (p) try { p.focus(); } catch (er) {}
    }
  });
  function pfInput(t) {
    var s = S.sheet, k = t.dataset.pf, v = t.type === 'checkbox' ? t.checked : t.value;
    if (k === 'slug') { v = slugify(v).replace(/-$/, '') + (/-$/.test(t.value) ? '-' : ''); s.slugTouched = true; if (t.value !== v) { var p = t.selectionStart; t.value = v; try { t.setSelectionRange(p, p); } catch (e) {} } }
    s.f[k] = v;
    if (k === 'name' && s.isNew && !s.slugTouched) { s.f.slug = slugify(v); var si = document.getElementById('pf-slug'); if (si) si.value = s.f.slug; }
    updatePreview();
  }
  // no pinch or double-tap zoom (iOS ignores user-scalable=no on its own)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) { document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('focusin', function (e) { if (e.target.id === 'pin') paintPin(); });
  document.addEventListener('focusout', function (e) { if (e.target.id === 'pin') setTimeout(paintPin, 0); });
  var lastWide = isDesktop();
  window.addEventListener('resize', function () {
    var w = isDesktop(); if (w === lastWide) return; lastWide = w;
    if (S.data) { if (w && S.sheet && S.sheet.type === 'lead') S.sheet = null; render(); }
  });
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferredInstall = e; S.data ? (S.view === 'profile' && render()) : renderLogin(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && S.token && D()) loadData(true); });
  // ───────── pull down to refresh (phones) ─────────
  (function () {
    var startY = null, dist = 0, busy = false, el = null, LIMIT = 70;
    var arrow = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>';
    function ind() {
      if (!el) { el = document.createElement('div'); el.id = 'ptr'; el.setAttribute('aria-hidden', 'true'); document.body.appendChild(el); }
      return el;
    }
    function canPull(t) {
      if (busy || !S.token || !D() || isDesktop() || S.sheet) return false;
      if (document.getElementById('ah') || window.scrollY > 0) return false;
      return !(t.closest && t.closest('.chips,.scroll-x,input,textarea,select'));
    }
    function hide() { var e = ind(); e.className = 'back'; e.style.transform = 'translateY(-70px)'; e.style.opacity = '0'; }
    document.addEventListener('touchstart', function (e) {
      startY = canPull(e.target) ? e.touches[0].clientY : null; dist = 0;
    }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (startY == null) return;
      var dy = e.touches[0].clientY - startY;
      if (dy <= 0 || window.scrollY > 0) { if (dist) hide(); startY = dy <= 0 ? startY : null; dist = 0; return; }
      e.preventDefault();
      dist = Math.min(dy * 0.5, LIMIT * 1.6);
      var x = ind(); x.className = dist >= LIMIT ? 'ready' : ''; if (!x.innerHTML || x.querySelector('.spin')) x.innerHTML = arrow;
      x.style.transform = 'translateY(' + (dist - 10) + 'px)'; x.style.opacity = String(Math.min(1, dist / 40));
    }, { passive: false });
    document.addEventListener('touchend', function () {
      if (startY == null) return;
      startY = null;
      if (dist < LIMIT) { hide(); dist = 0; return; }
      dist = 0; busy = true;
      var x = ind(); x.className = 'back'; x.style.transform = 'translateY(50px)'; x.style.opacity = '1'; x.innerHTML = '<div class="spin"></div>';
      if (navigator.vibrate) try { navigator.vibrate(10); } catch (er) {}
      var t0 = Date.now();
      loadData(true).then(function (ok) {
        rerenderKeepScroll();
        setTimeout(function () { busy = false; hide(); toast(ok ? 'Up to date' : 'Couldn’t refresh – check your connection', !ok); }, Math.max(0, 500 - (Date.now() - t0)));
      });
    });
  })();

  // hairline under the fixed top bar once the page scrolls
  window.addEventListener('scroll', function () {
    var bar = document.querySelector('.lt,.page-head'); if (bar) bar.classList.toggle('scrolled', window.scrollY > 4);
    var tb = document.querySelector('.tools-bar'); if (tb) tb.classList.toggle('scrolled', tb.getBoundingClientRect().top <= 0 && window.scrollY > 4);
  }, { passive: true });
  setInterval(function () { if (document.visibilityState === 'visible' && S.token && D()) loadData(true); }, 3 * 60 * 1000);

  // ───────── demo backend (demo.js) – used when no API_URL is set ─────────
  var Demo = window.LeadDemo;

  // ───────── start ─────────
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  if (S.token) {
    ls('seen', Date.now());
    var cached = ls('cache');
    if (cached && cached.data) {
      S.data = cached.data; render(); afterHoursCheck(); initPush();
      loadData(true);
    } else loadData();
  } else { renderLogin(); loadNames(); }
})();
