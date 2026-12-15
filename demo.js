/* Lead Studio – demo backend. Used when config.js has no API_URL (or the address has ?demo), so the app and
   landing pages can be tried with sample data. Everything is kept in this browser only. */
(function () {
  'use strict';
  var KEY = 'lstudio.demo.v2';
  var CLOSED = ['Dined', 'Cancelled', 'No Show', 'Not Interested', 'Duplicate'];
  var STATUSES = ['New Lead', 'Contacted', 'No Answer', 'Awaiting Reply', 'Booking Confirmed', 'Dined', 'Cancelled', 'No Show', 'Not Interested', 'Duplicate'];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function slug(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function ls(k, v) { try { if (arguments.length === 1) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
  // a soft abstract cover so the demo looks real without downloading photos
  function cover(a, b, c) {
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient><radialGradient id="r" cx=".75" cy=".25" r=".6"><stop offset="0" stop-color="' + c + '" stop-opacity=".9"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient></defs><rect width="800" height="600" fill="url(#g)"/><rect width="800" height="600" fill="url(#r)"/><g fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"><circle cx="160" cy="470" r="120"/><circle cx="160" cy="470" r="180"/><circle cx="640" cy="120" r="70"/></g></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function build() {
    var r = rng(7), pick = function (a) { return a[Math.floor(r() * a.length)]; };
    var today = new Date(); today.setHours(0, 0, 0, 0);
    function rel(d) { var x = new Date(today); x.setDate(x.getDate() + d); return dayKey(x); }
    var pages = [
      { slug: 'winter-weddings', name: 'Winter Weddings 2027', status: 'Live', start: rel(-30), end: rel(90), headline: 'Your winter wedding, beautifully planned',
        subtext: 'Ballroom packages for 90 to 350 guests, with a dedicated wedding planner from your first call to the last dance.',
        cover: cover('#5B3A29', '#C9A27E', '#F3E3CF'), logo: '', color: '#7A4E2D', button: 'Get my wedding quote', paxLabel: 'Number of guests',
        paxOptions: 'Less than 100, 100 - 200, 200 - 350, 350+', emailRequired: true, thanksTitle: 'Thank you!',
        thanksText: 'Our wedding team will call you within one working day.', whatsapp: '971500000000', privacy: 'By sending this form you agree that our team may contact you about your enquiry.',
        assign: 'Round robin', alertEmails: '', pixel: '', ga4: '', brief: 'Push the Fursa Ballroom winter package from AED 199 per person.', createdAt: rel(-30) + 'T09:00:00Z' },
      { slug: 'corporate-year-end', name: 'Corporate Year-End 2026', status: 'Live', start: rel(-12), end: rel(20), headline: 'Year-end parties your team will talk about',
        subtext: 'Gala dinners, awards nights and team celebrations from 20 to 400 guests.', cover: cover('#0B2545', '#13315C', '#8DA9C4'), logo: '', color: '#13315C',
        button: 'Plan my party', paxLabel: 'How many guests?', paxOptions: '20 - 50, 50 - 100, 100 - 200, 200+', emailRequired: true,
        thanksTitle: 'Thanks – we’re on it', thanksText: 'A member of our events team will be in touch today.', whatsapp: '', privacy: '',
        assign: 'Omar Chaaban', alertEmails: '', pixel: '', ga4: '', brief: 'Packages from AED 180 per person. Free welcome drink for 100+ guests.', createdAt: rel(-12) + 'T09:00:00Z' },
      { slug: 'brunch-groups', name: 'Group Brunch', status: 'Paused', start: rel(-60), end: '', headline: 'Friday brunch for groups', subtext: 'Celebrate with 10 or more friends.',
        cover: cover('#1E5631', '#A4DE02', '#F6FFE0'), logo: '', color: '#1E5631', button: 'Book my table', paxLabel: 'Group size', paxOptions: '10 - 20, 20 - 40, 40+',
        emailRequired: false, thanksTitle: 'Lovely!', thanksText: 'We’ll confirm your table by WhatsApp.', whatsapp: '', privacy: '', assign: 'Unassigned', alertEmails: '', pixel: '', ga4: '', brief: '', createdAt: rel(-60) + 'T09:00:00Z' }
    ];
    var users = [
      { name: 'Shrikant Trivedi', role: 'Admin', team: '', pages: [], email: '', active: true, pin: '', photo: '' },
      { name: 'Ghada Elgabry', role: 'Member', team: 'Events', pages: ['winter-weddings', 'brunch-groups'], email: '', active: true, pin: '', photo: '' },
      { name: 'Madelene Espejo', role: 'Member', team: 'Events', pages: ['winter-weddings'], email: '', active: true, pin: '', photo: '' },
      { name: 'Sarah Mokhtar', role: 'Member', team: 'Events', pages: ['winter-weddings'], email: '', active: true, pin: '', photo: '' },
      { name: 'Yasmin Agami', role: 'Member', team: 'Sales', pages: ['corporate-year-end'], email: '', active: true, pin: '', photo: '' },
      { name: 'Omar Chaaban', role: 'Member', team: 'Sales', pages: ['corporate-year-end'], email: '', active: true, pin: '', photo: '' }
    ];
    var FN = ['Layla', 'Omar', 'Priya', 'Daniel', 'Maria', 'Hassan', 'Aisha', 'Joel', 'Fatima', 'Ravi', 'Nadia', 'Karim', 'Sofia', 'Yusuf', 'Grace', 'Imran', 'Hana', 'Marco', 'Zainab', 'Leo', 'Noor', 'Arjun', 'Salma', 'Tariq'];
    var LN = ['Haddad', 'Khan', 'Menon', 'Santos', 'Reyes', 'Ali', 'Rahman', 'Fernandes', 'Nasser', 'Kapoor', 'Saleh', 'Cruz', 'Iqbal', 'Pereira', 'Aziz', 'Gomez', 'Joseph'];
    var STAT = ['New Lead', 'New Lead', 'New Lead', 'Contacted', 'Contacted', 'No Answer', 'Awaiting Reply', 'Awaiting Reply', 'Booking Confirmed', 'Booking Confirmed', 'Dined', 'Cancelled', 'No Show', 'Not Interested'];
    var SRC = ['instagram', 'instagram', 'facebook', 'facebook', 'google', '', 'whatsapp'];
    var leads = [], n = 0;
    function mk(pg, who, from, to, count) {
      var opts = pg.paxOptions.split(/\s*,\s*/);
      for (var i = 0; i < count; i++) {
        var fn = pick(FN), ln = pick(LN), st = pick(STAT), d = Math.round(from + r() * (to - from));
        var at = new Date(today.getTime() + d * 864e5 + (9 + Math.floor(r() * 12)) * 36e5);
        var l = { id: 'D' + (++n), page: pg.slug, name: fn + ' ' + ln, mobile: '9715' + Math.floor(10000000 + r() * 89999999),
          email: (fn + '.' + ln + Math.floor(r() * 90 + 10)).toLowerCase() + '@example.com', pax: pick(opts), status: st, assigned: who.length ? pick(who) : '',
          comments: '', followUp: '', addedAt: at.toISOString(), date: dayKey(at), source: pick(SRC), medium: '', campaign: '', referrer: '' };
        if (st !== 'New Lead' && r() > 0.35) l.comments = (at.getDate()) + '-' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][at.getMonth()] + ' (' + (l.assigned || 'Team') + '): ' + pick(['Called, sent the package on WhatsApp', 'Wants to see the ballroom this weekend', 'Comparing two venues, budget around AED 180 pp', 'No answer – sent a WhatsApp message']);
        if (CLOSED.indexOf(st) < 0 && r() > 0.55) { var fd = new Date(); fd.setDate(fd.getDate() + Math.round(r() * 6 - 2)); fd.setHours(10 + Math.floor(r() * 7), r() > 0.5 ? 30 : 0, 0, 0); l.followUp = fd.toISOString(); }
        leads.push(l);
      }
    }
    mk(pages[0], ['Ghada Elgabry', 'Madelene Espejo', 'Sarah Mokhtar'], -29, 0, 48);
    mk(pages[1], ['Omar Chaaban', 'Yasmin Agami'], -11, 0, 21);
    mk(pages[2], ['Ghada Elgabry'], -58, -20, 9);
    // a returning person (same number on two pages) and two leads from the last hour
    leads[50].mobile = leads[3].mobile; leads[50].name = leads[3].name;
    leads.slice(46, 48).forEach(function (l) { l.addedAt = new Date(Date.now() - 25 * 60000).toISOString(); l.date = dayKey(new Date()); l.status = 'New Lead'; l.followUp = ''; });
    var views = { 'winter-weddings': 1312, 'corporate-year-end': 486, 'brunch-groups': 220 };
    return { pages: pages, users: users, leads: leads, views: views, sessions: {}, rr: {} };
  }
  function db() { var x = ls(KEY); if (!x) { x = build(); ls(KEY, x); } return x; }
  function state(p) {
    var t = dayKey(new Date()), s = String(p.status || 'Live').toLowerCase();
    if (s === 'paused' || s === 'archived') return s;
    if (p.start && p.start > t) return 'upcoming';
    if (p.end && p.end < t) return 'ended';
    return 'live';
  }
  function opts(p) { return String(p.paxOptions || '').split(/\s*[,\n]\s*/).filter(String); }
  function pub(p) {
    return { slug: p.slug, name: p.name, state: state(p), status: p.status, start: p.start, end: p.end, headline: p.headline, subtext: p.subtext, cover: p.cover, logo: p.logo,
      color: p.color, button: p.button, paxLabel: p.paxLabel, paxOptions: opts(p), emailRequired: p.emailMode ? p.emailMode === 'required' : !!p.emailRequired, emailMode: p.emailMode || (p.emailRequired ? 'required' : 'optional'),
      eyebrow: p.eyebrow || '', details: p.details || '', packages: p.packages || '', offerNote: p.offerNote || '', buttonNote: p.buttonNote || '', thanksTitle: p.thanksTitle, thanksText: p.thanksText,
      whatsapp: p.whatsapp, privacy: p.privacy, pixel: p.pixel, ga4: p.ga4 };
  }
  function user(x, n) { return x.users.filter(function (u) { return u.name.toLowerCase() === String(n || '').toLowerCase(); })[0]; }
  function auth(x, t) { var n = x.sessions[t], u = n && user(x, n); if (!u || !u.active) throw new Error('SIGNED_OUT'); return u; }
  function admin(x, t) { var u = auth(x, t); if (u.role !== 'Admin') throw new Error('Only the admin can do that'); return u; }
  function session(x, u) { var t = 'T' + Math.random().toString(36).slice(2); x.sessions[t] = u.name; return { token: t, name: u.name, data: H.data(x, { token: t }) }; }
  function markRet(list, x) {
    var names = {}; x.pages.forEach(function (p) { names[p.slug] = p.name; });
    var first = {};
    list.slice().sort(function (a, b) { return a.addedAt.localeCompare(b.addedAt); }).forEach(function (l) {
      var k = String(l.mobile).slice(-9), f = first[k];
      if (f && f.page !== l.page) l.returning = { date: f.date, page: names[f.page], pax: f.pax, status: f.status, assigned: f.assigned };
      if (!f) first[k] = l;
    });
  }
  var H = {
    page: function (x, b) { var p = x.pages.filter(function (y) { return y.slug === b.slug; })[0]; if (!p) return { missing: true }; if (!b.preview) { x.views[p.slug] = (x.views[p.slug] || 0) + 1; x.people = x.people || {}; if (b.u) x.people[p.slug] = (x.people[p.slug] || 0) + 1; } return { page: pub(p) }; },
    submit: function (x, b) {
      var p = x.pages.filter(function (y) { return y.slug === b.slug; })[0];
      if (!p || state(p) !== 'live') throw new Error('This offer is closed. Thank you for your interest.');
      if (b.website || b.t < 2000) return { thanks: true };
      var members = x.users.filter(function (u) { return u.active && u.role !== 'Admin' && u.pages.indexOf(p.slug) >= 0; }).map(function (u) { return u.name; });
      var who = '';
      if (p.assign === 'Round robin' && members.length) { var i = x.rr[p.slug] || 0; x.rr[p.slug] = i + 1; who = members[i % members.length]; }
      else if (p.assign && p.assign !== 'Unassigned') who = p.assign;
      var now = new Date();
      var dup = x.leads.some(function (l) { return l.page === p.slug && l.status !== 'Duplicate' && String(l.mobile).slice(-9) === String(b.mobile).slice(-9) && (now - new Date(l.addedAt)) < 60 * 864e5; });
      x.leads.push({ id: 'D' + (x.leads.length + 1) + Math.random().toString(36).slice(2, 5), page: p.slug, name: b.name, mobile: b.mobile, email: b.email || '', pax: b.pax || '', package: b.package || '',
        status: dup ? 'Duplicate' : 'New Lead', assigned: dup ? '' : who, comments: '', followUp: '', addedAt: now.toISOString(), date: dayKey(now),
        source: b.utm_source || '', medium: b.utm_medium || '', campaign: b.utm_campaign || '', referrer: b.ref || '' });
      return { thanks: true };
    },
    names: function (x) { return { names: x.users.filter(function (u) { return u.active; }).map(function (u) { return { name: u.name, hasPin: !!u.pin, admin: u.role === 'Admin' }; }) }; },
    setPin: function (x, b) { var u = user(x, b.name); u.pin = b.pin; return session(x, u); },
    login: function (x, b) { var u = user(x, b.name); if (!u.pin) return { needsPin: true }; return session(x, u); },
    logout: function (x, b) { delete x.sessions[b.token]; return {}; },
    changePin: function (x, b) { auth(x, b.token).pin = b.newPin; return {}; },
    data: function (x, b) {
      var u = auth(x, b.token), isAdmin = u.role === 'Admin';
      var all = JSON.parse(JSON.stringify(x.leads)); markRet(all, x);
      var vis = x.pages.filter(function (p) { return isAdmin || u.pages.indexOf(p.slug) >= 0; });
      var slugs = vis.map(function (p) { return p.slug; });
      var leads = all.filter(function (l) { return l.status !== 'Duplicate' && slugs.indexOf(l.page) >= 0; });
      return {
        me: { name: u.name, role: u.role, team: u.team, pages: isAdmin ? ['ALL'] : u.pages, extId: slug(u.name) },
        pages: vis.map(function (p) {
          var o = pub(p), mine = leads.filter(function (l) { return l.page === p.slug; });
          o.brief = p.brief; o.assign = p.assign; o.alertEmails = isAdmin ? p.alertEmails : ''; o.createdAt = p.createdAt; o.views = x.views[p.slug] || 0; o.people = (x.people || {})[p.slug] || Math.round(o.views * 0.62);
          o.stats = { total: mine.length, won: mine.filter(function (l) { return l.status === 'Booking Confirmed' || l.status === 'Dined'; }).length, open: mine.filter(function (l) { return CLOSED.indexOf(l.status) < 0; }).length };
          return o;
        }),
        leads: leads,
        users: x.users.map(function (v) { return { name: v.name, team: v.team, role: v.role, active: v.active, photo: v.photo || '', pages: v.role === 'Admin' ? ['ALL'] : v.pages, email: isAdmin ? v.email : undefined, hasPin: !!v.pin }; }),
        statuses: STATUSES, closed: CLOSED, oneSignalAppId: '', serverTime: new Date().toISOString()
      };
    },
    update: function (x, b) {
      var u = auth(x, b.token), l = x.leads.filter(function (y) { return y.id === b.id; })[0];
      if (!l) throw new Error('Lead not found');
      if (u.role !== 'Admin' && u.pages.indexOf(l.page) < 0) throw new Error('You do not have access to this landing page');
      if (b.status !== undefined) l.status = b.status;
      if (b.followUp !== undefined) l.followUp = b.followUp;
      if (b.assigned !== undefined) l.assigned = b.assigned;
      if (b.comment) { var d = new Date(); l.comments = (l.comments ? l.comments + ' || ' : '') + d.getDate() + '-' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' (' + u.name + '): ' + b.comment; }
      l.updatedAt = new Date().toISOString(); l.updatedBy = u.name;
      return { lead: JSON.parse(JSON.stringify(l)) };
    },
    pageSave: function (x, b) {
      var u = admin(x, b.token), p = b.page || {};
      if (!/^[a-z0-9][a-z0-9-]{1,59}$/.test(p.slug || '')) throw new Error('The link name can use small letters, numbers and dashes only');
      var ex = x.pages.filter(function (y) { return y.slug === p.slug; })[0];
      if (b.isNew && ex) throw new Error('That link is already used by "' + ex.name + '". Pick another.');
      if (!ex) { ex = { slug: p.slug, createdAt: new Date().toISOString(), createdBy: u.name, status: 'Live' }; x.pages.push(ex); }
      Object.keys(p).forEach(function (k) { if (k !== 'slug') ex[k] = p[k]; });
      if (b.members) x.users.forEach(function (v) {
        if (v.role === 'Admin') return;
        var has = v.pages.indexOf(p.slug) >= 0, want = b.members.indexOf(v.name) >= 0;
        if (has && !want) v.pages.splice(v.pages.indexOf(p.slug), 1); if (!has && want) v.pages.push(p.slug);
      });
      return { slug: p.slug };
    },
    upload: function (x, b) { admin(x, b.token); return { url: b.data }; },
    access: function (x, b) { admin(x, b.token); user(x, b.name).pages = b.pages; return {}; },
    userSave: function (x, b) {
      admin(x, b.token); var u = user(x, b.name);
      if (!u) { x.users.push({ name: b.name, role: 'Member', team: b.team || '', pages: b.pages || [], email: b.email || '', active: true, pin: '', photo: '' }); return {}; }
      ['team', 'email', 'active', 'pages'].forEach(function (k) { if (b[k] !== undefined) u[k] = b[k]; });
      return {};
    },
    resetPin: function (x, b) { admin(x, b.token); user(x, b.name).pin = ''; return {}; },
    photoSave: function (x, b) { var a = auth(x, b.token), u = user(x, b.name || a.name); if (a.role !== 'Admin' && u.name !== a.name) throw new Error('You can only change your own photo'); u.photo = b.photo; return {}; }
  };
  window.LeadDemo = {
    call: function (action, body) {
      return new Promise(function (res) { setTimeout(res, 250); }).then(function () {
        var x = db(), fn = H[action];
        try { if (!fn) throw new Error('Unknown action'); var out = fn(x, body || {}) || {}; ls(KEY, x); out.ok = true; return out; }
        catch (e) { return { ok: false, error: e.message }; }
      });
    },
    reset: function () { try { localStorage.removeItem(KEY); } catch (e) {} }
  };
})();
