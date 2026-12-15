/**
 * Lead Studio – backend (Google Apps Script, bound to the Lead Studio Google Sheet).
 *
 * Landing pages collect leads (name, mobile, email, number of guests) into the "Leads" tab.
 * The team works the leads in the Lead Studio app; the admin builds the landing pages there.
 *
 * Setup: see SETUP.md. In short – paste this file, run setup() once, deploy as a web app
 * (Execute as: Me, Who has access: Anyone) and put the /exec URL into config.js.
 */

var CFG = {
  ADMIN_NAME: 'Shrikant Trivedi',          // the first admin (created by setup)
  APP_NAME: 'Lead Studio',                  // used in notifications and emails
  APP_URL: 'https://strivedi6.github.io/bookings/',                              // e.g. https://strivedi6.github.io/LeadStudio/  (links in notifications)
  TIMEZONE: 'Asia/Dubai',
  SESSION_DAYS: 90,
  WEEKEND_DAYS: [6, 7],                     // 1 = Monday … 7 = Sunday  → Saturday, Sunday
  IMAGE_FOLDER: 'Lead Studio images',       // Drive folder for landing page covers and logos
  DUPLICATE_DAYS: 60,                       // same mobile or email on the same page within this many days = duplicate
  GITHUB_REPO: 'strivedi6/bookings',        // landing pages are copied here as pages/<link>.json so they open instantly
  GITHUB_BRANCH: 'main'                     // (needs a GITHUB_TOKEN in Script properties – see publishAllPages)
};

var STATUSES = ['New Lead', 'Contacted', 'No Answer', 'Awaiting Reply', 'Booking Confirmed', 'Dined', 'Cancelled', 'No Show', 'Not Interested', 'Duplicate', 'Spam'];
var CLOSED = ['Dined', 'Cancelled', 'No Show', 'Not Interested', 'Duplicate', 'Spam'];
var HIDDEN = ['Duplicate', 'Spam'];   // saved in the sheet, shown in the app only when that status is picked in the filter
var WON = ['Booking Confirmed', 'Dined'];

var TAB = { pages: 'Pages', leads: 'Leads', users: 'Users' };
var PAGE_COLS = [['slug', 'Slug'], ['name', 'Name'], ['status', 'Status'], ['start', 'Start'], ['end', 'End'],
  ['headline', 'Headline'], ['subtext', 'Subtext'], ['cover', 'Cover'], ['logo', 'Logo'], ['color', 'Colour'],
  ['button', 'Button'], ['paxLabel', 'Guests Question'], ['paxOptions', 'Guests Options'], ['emailRequired', 'Email Required'],
  ['thanksTitle', 'Thank You Title'], ['thanksText', 'Thank You Text'], ['whatsapp', 'WhatsApp'], ['privacy', 'Privacy Note'],
  ['assign', 'Assign'], ['alertEmails', 'Alert Emails'], ['pixel', 'Meta Pixel'], ['ga4', 'GA4'], ['brief', 'Team Brief'],
  ['eyebrow', 'Eyebrow'], ['details', 'Event Details'], ['packages', 'Packages'], ['offerNote', 'Offer Note'], ['buttonNote', 'Button Note'],
  ['createdAt', 'Created At'], ['createdBy', 'Created By'], ['updatedAt', 'Updated At']];
var LEAD_COLS = [['id', 'Lead ID'], ['received', 'Received'], ['page', 'Page'], ['name', 'Name'], ['mobile', 'Mobile'],
  ['email', 'Email'], ['pax', 'Guests'], ['status', 'Status'], ['assigned', 'Assigned'], ['comments', 'Comments'],
  ['followUp', 'Follow-up At'], ['reminderSent', 'Reminder Sent'], ['source', 'Source'], ['medium', 'Medium'],
  ['campaign', 'Campaign'], ['referrer', 'Referrer'], ['updatedAt', 'Updated At'], ['updatedBy', 'Updated By'], ['package', 'Package']];
var USER_COLS = [['name', 'Name'], ['role', 'Role'], ['team', 'Team'], ['pages', 'Pages'], ['email', 'Email'], ['active', 'Active'],
  ['pinHash', 'PIN Hash'], ['pinSalt', 'PIN Salt'], ['pinSetAt', 'PIN Set At'], ['photo', 'Photo']];

// text the public can type never becomes a formula in the sheet
function safe_(v) { v = String(v == null ? '' : v).trim(); return /^[=+\-@]/.test(v) ? "'" + v : v; }

// ─────────────────────────── menu & entry points ───────────────────────────
// Adds the Lead Studio menu when the sheet is opened. Run from the editor it has no sheet to add to, so it just stops quietly.
function onOpen() {
  try {
    SpreadsheetApp.getUi().createMenu('Lead Studio')
      .addItem('Send me a test notification', 'testNotification')
      .addItem('Run setup', 'setup')
      .addItem('Publish all landing pages (fast links)', 'publishAllPages')
      .addToUi();
  } catch (e) {}
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'page') return json_(run_(function () { return API.page(p); }));
  return ContentService.createTextOutput(CFG.APP_NAME + ' backend is running.');
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) { return json_({ ok: false, error: 'Bad request' }); }
  return json_(run_(function () {
    var fn = API[body.action];
    if (!fn) throw new Error('Unknown action');
    return fn(body);
  }));
}
function run_(fn) {
  USERS_ = null;
  try { var out = fn() || {}; out.ok = true; return out; }
  catch (err) { return { ok: false, error: String(err && err.message || err) }; }
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// ─────────────────────────── API ───────────────────────────
var API = {
  // ── public: the landing page ──
  page: function (r) {
    var slug = String(r.slug || r.p || '').toLowerCase().trim();
    var cache = CacheService.getScriptCache(), hit = cache.get('PG_' + slug), cfg;
    if (hit) cfg = JSON.parse(hit);
    else {
      var pg = findPage_(slug);
      if (!pg) return { missing: true };
      cfg = publicPage_(pg);
      cache.put('PG_' + slug, JSON.stringify(cfg), 21600);
    }
    // the landing page now counts its visit separately (action "view") so this stays quick; older links still count here
    if (!r.preview && !r.nc) countView_(slug, r.u === '1');
    return { page: cfg };
  },
  // public: one visit to a landing page, sent in the background once the page is showing
  view: function (r) {
    var slug = String(r.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (slug && r.kind === 'start') countStart_(slug);
    else if (slug) countView_(slug, String(r.u) === '1');
    return {};
  },

  submit: function (r) {
    var slug = String(r.slug || '').toLowerCase().trim();
    var pg = findPage_(slug);
    if (!pg) throw new Error('This page is no longer available.');
    var state = pageState_(pg);
    if (state !== 'live') throw new Error('This offer is closed. Thank you for your interest.');
    // simple spam checks: a hidden field people never fill, and nobody fills a form in under 1.5 seconds.
    // Caught entries are still saved (status "Spam", hidden in the app) so nothing disappears without a trace.
    var spam = r.website ? 'hidden field filled in' : (Number(r.t || 0) < 1500 ? 'sent within ' + Number(r.t || 0) + ' ms' : '');
    var name = String(r.name || '').replace(/\s+/g, ' ').trim();
    var mobile = String(r.mobile || '').replace(/[^\d]/g, '');
    var email = String(r.email || '').trim().toLowerCase();
    var pax = String(r.pax || '').trim(), emode = emailMode_(pg), pkg = String(r.package || '').trim();
    if (emode === 'hidden') email = '';
    if (name.length < 2 || name.length > 80) throw new Error('Please enter your full name.');
    if (mobile.length < 7 || mobile.length > 15) throw new Error('Please enter a valid mobile number.');
    if ((email || emode === 'required') && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Please enter a valid email address.');
    var opts = paxOptions_(pg);
    if (opts.length && opts.indexOf(pax) < 0) throw new Error('Please choose the number of guests.');
    var pkgNames = packages_(pg).map(function (x) { return x.name; });
    if (pkg && pkgNames.indexOf(pkg) < 0 && pkg !== 'Not decided yet') pkg = '';
    // the same person pressing submit twice in a row is one lead
    var cache = CacheService.getScriptCache(), quick = 'SUB_' + slug + '_' + mobile.slice(-9) + '_' + slug_(name);
    if (cache.get(quick)) return { thanks: true };
    cache.put(quick, '1', 90);

    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    var lead;
    try {
      var t = readTable_(TAB.leads, LEAD_COLS), now = new Date();
      var key9 = mobile.slice(-9), cutoff = now.getTime() - CFG.DUPLICATE_DAYS * 864e5, dupOf = null;
      t.rows.forEach(function (x) {
        if (dupOf || x.page !== slug || HIDDEN.indexOf(x.status) >= 0) return;
        var same = (key9 && String(x.mobile).replace(/\D/g, '').slice(-9) === key9) || (email && String(x.email).toLowerCase() === email);
        if (same && asDate_(x.received) && asDate_(x.received).getTime() >= cutoff) dupOf = x;
      });
      var assigned = (dupOf || spam) ? '' : pickAssignee_(pg);
      lead = {
        id: 'L' + Utilities.getUuid().replace(/-/g, '').slice(0, 10), received: now, page: slug,
        name: safe_(name), mobile: mobile, email: safe_(email), pax: safe_(pax), package: safe_(pkg),
        status: spam ? 'Spam' : (dupOf ? 'Duplicate' : 'New Lead'), assigned: assigned,
        comments: spam ? 'Held back by the spam check: ' + spam : (dupOf ? 'Duplicate of ' + dupOf.id + ' (' + dupOf.name + ')' : ''),
        source: safe_(String(r.utm_source || '').slice(0, 80)), medium: safe_(String(r.utm_medium || '').slice(0, 80)),
        campaign: safe_(String(r.utm_campaign || '').slice(0, 120)), referrer: safe_(String(r.ref || '').slice(0, 200))
      };
      textColumns_(t);
      appendRow_(t, lead);
    } finally { lock.releaseLock(); }
    if (lead.status === 'New Lead') alertNewLead_(pg, lead);
    return { thanks: true };
  },

  // ── sign-in ──
  names: function () {
    return { names: readUsers_().filter(function (u) { return u.active; }).map(function (u) {
      return { name: u.name, hasPin: !!u.pinHash, admin: u.role === 'Admin' };
    }) };
  },
  setPin: function (r) {
    var u = findUser_(r.name);
    if (!u || !u.active) throw new Error('Name not found');
    if (u.pinHash) throw new Error('A passcode is already set. Ask your admin to reset it.');
    if (!/^\d{4}$/.test(String(r.pin))) throw new Error('Passcode must be 4 digits');
    savePin_(u, String(r.pin));
    return withData_(startSession_(u), u);
  },
  login: function (r) {
    var u = findUser_(r.name);
    if (!u || !u.active) throw new Error('Name not found');
    if (!u.pinHash) return { needsPin: true };
    var cache = CacheService.getScriptCache(), fk = 'FAIL_' + slug_(u.name), fails = Number(cache.get(fk) || 0);
    if (fails >= 5) throw new Error('Too many tries. Wait 10 minutes and try again.');
    if (hash_(u.pinSalt, String(r.pin)) !== u.pinHash) { cache.put(fk, String(fails + 1), 600); throw new Error('Wrong passcode'); }
    cache.remove(fk);
    return withData_(startSession_(u), u);
  },
  logout: function (r) { if (r.token) PropertiesService.getScriptProperties().deleteProperty('S_' + r.token); return {}; },
  changePin: function (r) {
    var u = auth_(r.token);
    if (hash_(u.pinSalt, String(r.oldPin)) !== u.pinHash) throw new Error('Current passcode is wrong');
    if (!/^\d{4}$/.test(String(r.newPin))) throw new Error('New passcode must be 4 digits');
    savePin_(u, String(r.newPin));
    return {};
  },

  // ── the app ──
  data: function (r) { return payload_(auth_(r.token)); },

  update: function (r) {
    var u = auth_(r.token);
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    var out, notifyTo = null;
    try {
      var t = readTable_(TAB.leads, LEAD_COLS);
      var lead = t.rows.filter(function (x) { return x.id === r.id; })[0];
      if (!lead) throw new Error('Lead not found – it may have been removed from the sheet');
      if (!canSeePage_(u, lead.page)) throw new Error('You do not have access to this landing page');
      var patch = { updatedAt: new Date(), updatedBy: u.name };
      if (r.status !== undefined) { if (STATUSES.indexOf(r.status) < 0) throw new Error('Unknown status'); patch.status = r.status; }
      if (r.followUp !== undefined) { patch.followUp = r.followUp ? new Date(r.followUp) : ''; patch.reminderSent = ''; }
      if (r.assigned !== undefined && r.assigned !== lead.assigned) {
        var target = r.assigned ? findUser_(r.assigned) : null;
        if (r.assigned && !target) throw new Error('Unknown team member');
        patch.assigned = target ? target.name : '';
        if (target && target.name !== u.name) notifyTo = target.name;
      }
      if (r.comment) {
        var stamp = Utilities.formatDate(new Date(), CFG.TIMEZONE, 'd-MMM');
        patch.comments = (lead.comments ? lead.comments + ' || ' : '') + stamp + ' (' + u.name + '): ' + String(r.comment).replace(/\s*\|\|\s*/g, ' / ').slice(0, 2000);
      }
      writeRow_(t, lead._row, patch);
      Object.keys(patch).forEach(function (k) { lead[k] = patch[k]; });
      out = leadOut_(lead);
    } finally { lock.releaseLock(); }
    if (notifyTo) notify_([notifyTo], u.name.split(' ')[0] + ' assigned you a lead', out.name + ' · ' + pageName_(out.page), link_('lead=' + out.id));
    return { lead: out };
  },

  // admin: create or edit a landing page
  pageSave: function (r) {
    var u = admin_(r.token), p = r.page || {};
    var slug = String(p.slug || '').toLowerCase().trim();
    if (!/^[a-z0-9][a-z0-9-]{1,59}$/.test(slug)) throw new Error('The link name can use small letters, numbers and dashes only');
    if (!String(p.name || '').trim()) throw new Error('Give the page a name');
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var t = readTable_(TAB.pages, PAGE_COLS);
      var existing = t.rows.filter(function (x) { return x.slug === slug; })[0];
      if (r.isNew && existing) throw new Error('That link is already used by "' + existing.name + '". Pick another.');
      if (!r.isNew && !existing) throw new Error('Page not found');
      var row = {};
      ['name', 'status', 'headline', 'subtext', 'cover', 'logo', 'color', 'button', 'paxLabel', 'paxOptions', 'thanksTitle',
        'thanksText', 'whatsapp', 'privacy', 'assign', 'alertEmails', 'pixel', 'ga4', 'brief', 'eyebrow', 'details', 'packages', 'offerNote', 'buttonNote'].forEach(function (k) {
        if (p[k] !== undefined) row[k] = safe_(p[k]);
      });
      if (p.emailMode !== undefined) row.emailRequired = { required: 'Required', optional: 'Optional', hidden: 'Hidden' }[p.emailMode] || 'Required';
      else if (p.emailRequired !== undefined) row.emailRequired = !!p.emailRequired;
      if (p.start !== undefined) row.start = p.start ? asDate_(p.start) : '';
      if (p.end !== undefined) row.end = p.end ? asDate_(p.end) : '';
      row.updatedAt = new Date();
      if (existing) writeRow_(t, existing._row, row);
      else { row.slug = slug; row.createdAt = new Date(); row.createdBy = u.name; if (!row.status) row.status = 'Live'; appendRow_(t, row); }
    } finally { lock.releaseLock(); }
    if (r.members) setPageMembers_(slug, r.members);
    CacheService.getScriptCache().remove('PG_' + slug);
    var published = publishPage_(slug);
    return { slug: slug, published: published };
  },

  // admin: upload a cover or logo; it is stored in Drive and shared by link so the landing page can show it
  upload: function (r) {
    admin_(r.token);
    var m = String(r.data || '').match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if (!m) throw new Error('That file is not an image we can use');
    var bytes = Utilities.base64Decode(m[2]);
    if (bytes.length > 6 * 1024 * 1024) throw new Error('That image is too large');
    var blob = Utilities.newBlob(bytes, m[1], (r.kind || 'image') + '-' + Date.now() + (m[1] === 'image/png' ? '.png' : '.jpg'));
    var file = imageFolder_().createFile(blob);
    try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); }
    catch (e) { throw new Error('Drive would not share the image publicly. Paste an image link instead.'); }
    return { url: 'https://lh3.googleusercontent.com/d/' + file.getId() };
  },

  access: function (r) {
    admin_(r.token);
    var target = findUser_(r.name); if (!target) throw new Error('User not found');
    writeUser_(target, { pages: (r.pages || []).join(', ') });
    return {};
  },
  userSave: function (r) {
    admin_(r.token);
    var name = String(r.name || '').trim(); if (!name) throw new Error('Name is required');
    var target = findUser_(name);
    if (!target) {
      var t = readTable_(TAB.users, USER_COLS);
      appendRow_(t, { name: safe_(name), role: 'Member', team: safe_(r.team || ''), pages: (r.pages || []).join(', '), email: safe_(r.email || ''), active: true });
      USERS_ = null;
      return {};
    }
    var patch = {};
    ['team', 'email'].forEach(function (k) { if (r[k] !== undefined) patch[k] = safe_(r[k]); });
    if (r.active !== undefined) patch.active = !!r.active;
    if (r.pages !== undefined) patch.pages = r.pages.join(', ');
    writeUser_(target, patch);
    if (r.active === false) endSessions_(target.name);
    return {};
  },
  resetPin: function (r) {
    admin_(r.token);
    var target = findUser_(r.name); if (!target) throw new Error('User not found');
    writeUser_(target, { pinHash: '', pinSalt: '', pinSetAt: '' });
    endSessions_(target.name);
    return {};
  },
  photoSave: function (r) {
    var u = auth_(r.token), target = r.name ? findUser_(r.name) : u;
    if (!target) throw new Error('User not found');
    if (u.role !== 'Admin' && target.name !== u.name) throw new Error('You can only change your own photo');
    var p = String(r.photo || '');
    if (p && !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(p)) throw new Error('That photo could not be read');
    if (p.length > 48000) throw new Error('That photo is too large');
    writeUser_(target, { photo: p });
    return {};
  }
};

// ─────────────────────────── what the app receives ───────────────────────────
function payload_(u) {
  var isAdmin = u.role === 'Admin';
  var pages = readTable_(TAB.pages, PAGE_COLS).rows.filter(function (p) { return p.slug; });
  var all = readTable_(TAB.leads, LEAD_COLS).rows.filter(function (l) { return l.id; }).map(leadOut_);
  markReturning_(all, pages);
  var views = viewCounts_();
  var visible = pages.filter(function (p) { return isAdmin || u.pages.indexOf(p.slug) >= 0; });
  var slugs = visible.map(function (p) { return p.slug; });
  var withHidden = all.filter(function (l) { return slugs.indexOf(l.page) >= 0; });
  var leads = withHidden.filter(function (l) { return HIDDEN.indexOf(l.status) < 0; });
  var outPages = visible.map(function (p) {
    var o = publicPage_(p);
    o.brief = p.brief || ''; o.assign = p.assign || ''; o.alertEmails = isAdmin ? (p.alertEmails || '') : '';
    o.createdAt = iso_(p.createdAt); o.views = views['V_' + p.slug] || 0; o.people = views['U_' + p.slug] || 0; o.starts = views['F_' + p.slug] || 0;
    o.packagesText = String(p.packages || ''); o.emailMode = emailMode_(p);
    var mine = leads.filter(function (l) { return l.page === p.slug; });
    o.stats = { total: mine.length, won: mine.filter(function (l) { return WON.indexOf(l.status) >= 0; }).length,
      open: mine.filter(function (l) { return CLOSED.indexOf(l.status) < 0; }).length };
    return o;
  });
  return {
    me: { name: u.name, role: u.role, team: u.team, pages: isAdmin ? ['ALL'] : u.pages, extId: slug_(u.name) },
    pages: outPages, leads: withHidden,
    users: readUsers_().map(function (x) {
      var o = { name: x.name, team: x.team, active: x.active, role: x.role, photo: x.photo, pages: x.role === 'Admin' ? ['ALL'] : x.pages };
      if (isAdmin) { o.email = x.email; o.hasPin = !!x.pinHash; }
      return o;
    }),
    statuses: STATUSES, closed: CLOSED,
    oneSignalAppId: prop_('ONESIGNAL_APP_ID') || '',
    serverTime: new Date().toISOString()
  };
}
function withData_(session, u) { session.data = payload_(u); return session; }

// Google Sheets turns answers like "3 - 4" into a date (4 March). Turn such a date back into "3 - 4".
function paxText_(v) {
  if (v instanceof Date && !isNaN(v)) return (v.getMonth() + 1) + ' - ' + v.getDate();
  return String(v == null ? '' : v);
}
// Columns the public fills in are kept as plain text, so the sheet never turns them into dates or rounded numbers
function textColumns_(t) {
  var p = PropertiesService.getScriptProperties();
  if (p.getProperty('LEAD_TEXT_COLS') === '2') return;
  ['id', 'mobile', 'pax', 'package', 'source', 'medium', 'campaign', 'name', 'email'].forEach(function (k) {
    if (t.map[k] !== undefined) t.sh.getRange(1, t.map[k] + 1, t.sh.getMaxRows(), 1).setNumberFormat('@');
  });
  p.setProperty('LEAD_TEXT_COLS', '2');
}
function leadOut_(l) {
  var rec = asDate_(l.received);
  return {
    id: l.id, page: l.page, name: String(l.name || '').trim() || '(no name)', mobile: String(l.mobile || ''), email: String(l.email || ''),
    pax: paxText_(l.pax), package: String(l.package || ''), status: String(l.status || '').trim() || 'New Lead', assigned: String(l.assigned || '').trim(),
    comments: String(l.comments || ''), followUp: iso_(l.followUp), addedAt: iso_(rec), date: rec ? dayKey_(rec) : '',
    source: String(l.source || ''), medium: String(l.medium || ''), campaign: String(l.campaign || ''), referrer: String(l.referrer || ''),
    updatedAt: iso_(l.updatedAt), updatedBy: String(l.updatedBy || '')
  };
}

// someone who already enquired on another landing page (same mobile or email)
function markReturning_(leads, pages) {
  var names = {}; pages.forEach(function (p) { names[p.slug] = p.name; });
  var sorted = leads.slice().sort(function (a, b) { return (a.addedAt || '').localeCompare(b.addedAt || ''); });
  var first = {};
  sorted.forEach(function (l) {
    if (HIDDEN.indexOf(l.status) >= 0) return;
    var keys = [String(l.mobile).replace(/\D/g, '').slice(-9), String(l.email).toLowerCase()].filter(function (k) { return k && k.length > 5; });
    var prev = null;
    keys.forEach(function (k) { if (!prev && first[k] && first[k].page !== l.page) prev = first[k]; });
    if (prev) l.returning = { date: prev.date, page: names[prev.page] || prev.page, pax: prev.pax, status: prev.status, assigned: prev.assigned };
    keys.forEach(function (k) { if (!first[k]) first[k] = l; });
  });
}

// ─────────────────────────── landing pages ───────────────────────────
function findPage_(slug) {
  if (!slug) return null;
  return readTable_(TAB.pages, PAGE_COLS).rows.filter(function (p) { return p.slug === slug; })[0] || null;
}
function pageName_(slug) { var p = findPage_(slug); return p ? p.name : slug; }
function pageState_(p) {
  var st = String(p.status || 'Live').toLowerCase();
  if (st === 'paused') return 'paused';
  if (st === 'archived') return 'archived';
  var today = dayKey_(new Date());
  if (p.start && dayKey_(asDate_(p.start)) > today) return 'upcoming';
  if (p.end && dayKey_(asDate_(p.end)) < today) return 'ended';
  return 'live';
}
// Email field: "Required", "Optional" or "Hidden" (older pages hold TRUE/FALSE)
function emailMode_(p) {
  var v = String(p.emailRequired == null ? '' : p.emailRequired).trim().toLowerCase();
  if (v === 'hidden') return 'hidden';
  return (v === 'required' || isTrue_(p.emailRequired)) ? 'required' : 'optional';
}
// Packages: one per line, "Name | price | old price" (the old price is optional)
function packages_(p) {
  return String(p.packages || '').split(/\n/).map(function (line) {
    var b = line.split('|').map(function (s) { return s.trim(); });
    return b[0] ? { name: b[0], price: b[1] || '', was: b[2] || '' } : null;
  }).filter(Boolean).slice(0, 6);
}
function paxOptions_(p) { return String(p.paxOptions || '').split(/\s*[,\n]\s*/).map(function (s) { return s.trim(); }).filter(String); }
function publicPage_(p) {
  return {
    slug: p.slug, name: p.name || '', state: pageState_(p), status: p.status || 'Live',
    start: p.start ? dayKey_(asDate_(p.start)) : '', end: p.end ? dayKey_(asDate_(p.end)) : '',
    headline: p.headline || '', subtext: p.subtext || '', cover: p.cover || '', logo: p.logo || '', color: p.color || '#002F61',
    button: p.button || '', paxLabel: p.paxLabel || '', paxOptions: paxOptions_(p), emailRequired: emailMode_(p) === 'required', emailMode: emailMode_(p),
    eyebrow: p.eyebrow || '', details: p.details || '', packages: packages_(p), offerNote: p.offerNote || '', buttonNote: p.buttonNote || '',
    thanksTitle: p.thanksTitle || '', thanksText: p.thanksText || '', whatsapp: String(p.whatsapp || '').replace(/[^\d]/g, ''),
    privacy: p.privacy || '', pixel: String(p.pixel || '').replace(/[^\d]/g, ''), ga4: String(p.ga4 || '').replace(/[^\w-]/g, '')
  };
}
function canSeePage_(u, slug) { return u.role === 'Admin' || u.pages.indexOf(slug) >= 0; }
function pageMembers_(slug) {
  return readUsers_().filter(function (u) { return u.active && u.role !== 'Admin' && u.pages.indexOf(slug) >= 0; }).map(function (u) { return u.name; });
}
function setPageMembers_(slug, members) {
  readUsers_().forEach(function (u) {
    if (u.role === 'Admin') return;
    var has = u.pages.indexOf(slug) >= 0, want = members.indexOf(u.name) >= 0;
    if (has === want) return;
    var list = u.pages.filter(function (s) { return s !== slug; });
    if (want) list.push(slug);
    writeUser_(u, { pages: list.join(', ') });
  });
}
// "Round robin" shares leads in turn among the page's team; a name sends every lead to that person
function pickAssignee_(p) {
  var mode = String(p.assign || '').trim();
  if (!mode || mode === 'Unassigned') return '';
  var members = pageMembers_(p.slug);
  if (mode === 'Round robin') {
    if (!members.length) return '';
    var props = PropertiesService.getScriptProperties(), k = 'RR_' + p.slug, i = Number(props.getProperty(k) || 0);
    props.setProperty(k, String(i + 1));
    return members[i % members.length];
  }
  var u = findUser_(mode);
  return u && u.active ? u.name : '';
}
// V_ counts every page open; U_ counts each phone/computer once (the page remembers it has been opened there)
function countView_(slug, first) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1500)) return;
  try {
    var p = PropertiesService.getScriptProperties(), k = 'V_' + slug; p.setProperty(k, String(Number(p.getProperty(k) || 0) + 1));
    if (first) { var u = 'U_' + slug; p.setProperty(u, String(Number(p.getProperty(u) || 0) + 1)); }
  }
  finally { lock.releaseLock(); }
}
// someone tapped into the form (first field) – shows how many people started filling it in
function countStart_(slug) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1500)) return;
  try { var p = PropertiesService.getScriptProperties(), k = 'F_' + slug; p.setProperty(k, String(Number(p.getProperty(k) || 0) + 1)); }
  finally { lock.releaseLock(); }
}
function viewCounts_() {
  var all = PropertiesService.getScriptProperties().getProperties(), out = {};
  Object.keys(all).forEach(function (k) { if (/^[VUF]_/.test(k)) out[k] = Number(all[k]) || 0; });
  return out;
}
function imageFolder_() {
  var id = prop_('IMAGE_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(CFG.IMAGE_FOLDER);
  PropertiesService.getScriptProperties().setProperty('IMAGE_FOLDER_ID', f.getId());
  return f;
}

// ─────────────────────────── notifications ───────────────────────────
function alertNewLead_(pg, lead) {
  var members = pageMembers_(pg.slug);
  var title = 'New lead · ' + pg.name;
  var body = lead.name + (lead.pax ? ' · ' + lead.pax : '') + (lead.package ? ' · ' + lead.package : '') + (lead.assigned ? ' · assigned to ' + lead.assigned.split(' ')[0] : '');
  var others = members.filter(function (n) { return n !== lead.assigned; });
  if (others.length) notify_(others, title, body, link_('lead=' + lead.id));
  if (lead.assigned) notify_([lead.assigned], 'New lead for you · ' + pg.name, lead.name + (lead.pax ? ' · ' + lead.pax : ''), link_('lead=' + lead.id));
  var to = String(pg.alertEmails || '').split(/[,;\s]+/).filter(function (x) { return /@/.test(x); });
  if (to.length) {
    try {
      MailApp.sendEmail({
        to: to.join(','), subject: title + ' – ' + lead.name,
        htmlBody: '<p><b>' + esc_(lead.name) + '</b> just filled in <b>' + esc_(pg.name) + '</b>.</p><p>Mobile: +' + esc_(lead.mobile) +
          '<br>Email: ' + esc_(lead.email || '—') + '<br>Guests: ' + esc_(lead.pax || '—') + (lead.package ? '<br>Package: ' + esc_(lead.package) : '') + '<br>Assigned to: ' + esc_(lead.assigned || 'nobody yet') +
          (lead.source ? '<br>Source: ' + esc_(lead.source) : '') + '</p>' + (CFG.APP_URL ? '<p><a href="' + link_('lead=' + lead.id) + '">Open in ' + esc_(CFG.APP_NAME) + '</a></p>' : '')
      });
    } catch (e) { console.log('Email failed: ' + e); }
  }
}
function link_(hash) { return CFG.APP_URL ? CFG.APP_URL + '#' + hash : ''; }

function notify_(names, title, body, url) {
  var appId = prop_('ONESIGNAL_APP_ID'), key = prop_('ONESIGNAL_REST_KEY');
  if (!appId || !key || !names || !names.length) return;
  var payload = { app_id: appId, target_channel: 'push', include_aliases: { external_id: names.map(slug_) }, headings: { en: title }, contents: { en: body } };
  if (url) payload.url = url;
  try {
    UrlFetchApp.fetch('https://api.onesignal.com/notifications', {
      method: 'post', contentType: 'application/json', headers: { Authorization: 'Key ' + key },
      payload: JSON.stringify(payload), muteHttpExceptions: true
    });
  } catch (e) { console.log('Push failed: ' + e); }
}

// every 5 minutes: follow-up reminders that are due
function tick() {
  USERS_ = null;
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return;
  try {
    var t = readTable_(TAB.leads, LEAD_COLS), now = new Date();
    t.rows.forEach(function (l) {
      var fu = asDate_(l.followUp); if (!fu || fu > now || !l.assigned || CLOSED.indexOf(l.status) >= 0) return;
      var stamp = fu.toISOString(); if (String(l.reminderSent) === stamp) return;
      notify_([l.assigned], 'Follow up: ' + l.name, 'Reminder you set · ' + pageName_(l.page) + (l.mobile ? ' · +' + l.mobile : ''), link_('lead=' + l.id));
      writeRow_(t, l._row, { reminderSent: stamp });
    });
  } finally { lock.releaseLock(); }
}

// 10 AM, Monday to Friday: everyone gets their numbers
function morningSummary() {
  USERS_ = null;
  var dow = Number(Utilities.formatDate(new Date(), CFG.TIMEZONE, 'u'));
  if (CFG.WEEKEND_DAYS.indexOf(dow) >= 0) return;
  var leads = readTable_(TAB.leads, LEAD_COLS).rows.map(leadOut_).filter(function (l) { return HIDDEN.indexOf(l.status) < 0; });
  var today = dayKey_(new Date()), now = new Date();
  readUsers_().filter(function (u) { return u.active; }).forEach(function (u) {
    var mine = leads.filter(function (l) { return u.role === 'Admin' ? true : l.assigned === u.name; });
    var open = mine.filter(function (l) { return CLOSED.indexOf(l.status) < 0; });
    var fresh = open.filter(function (l) { return l.status === 'New Lead'; }).length;
    var due = open.filter(function (l) { return l.followUp && dayKey_(new Date(l.followUp)) === today; }).length;
    var over = open.filter(function (l) { return l.followUp && new Date(l.followUp) < now && dayKey_(new Date(l.followUp)) !== today; }).length;
    if (!open.length) return;
    var title = u.role === 'Admin' ? 'Team snapshot' : 'Good morning, ' + u.name.split(' ')[0];
    var body = open.length + ' open lead' + (open.length === 1 ? '' : 's') + ' · ' + fresh + ' new · ' + due + ' due today' + (over ? ' · ' + over + ' overdue' : '');
    notify_([u.name], title, body, link_(''));
    if (u.email) { try { MailApp.sendEmail(u.email, CFG.APP_NAME + ' – ' + title, body + (CFG.APP_URL ? '\n\n' + CFG.APP_URL : '')); } catch (e) {} }
  });
}

// ─────────────────────────── fast landing pages ───────────────────────────
// Each page's public details are copied to GitHub (pages/<link>.json) so the landing page opens straight away,
// without waiting for Apps Script. Needs a GitHub token saved as the Script property GITHUB_TOKEN
// (fine-grained token, only the bookings repository, Contents: Read and write). Without it nothing changes.
function publishPage_(slug) {
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token || !CFG.GITHUB_REPO) return false;
  try {
    var pg = findPage_(slug); if (!pg) return false;
    var path = 'pages/' + slug + '.json';
    var url = 'https://api.github.com/repos/' + CFG.GITHUB_REPO + '/contents/' + path;
    var head = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
    var text = JSON.stringify(publicPage_(pg));
    var cur = UrlFetchApp.fetch(url + '?ref=' + CFG.GITHUB_BRANCH, { headers: head, muteHttpExceptions: true }), sha = '';
    if (cur.getResponseCode() === 200) {
      var old = JSON.parse(cur.getContentText());
      sha = old.sha;
      if (Utilities.newBlob(Utilities.base64Decode(String(old.content || '').replace(/\s/g, ''))).getDataAsString('UTF-8') === text) return true;
    }
    var body = { message: 'Update landing page ' + slug, branch: CFG.GITHUB_BRANCH, content: Utilities.base64Encode(text, Utilities.Charset.UTF_8) };
    if (sha) body.sha = sha;
    var res = UrlFetchApp.fetch(url, { method: 'put', headers: head, contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
    var ok = res.getResponseCode() < 300;
    if (!ok) console.warn('GitHub publish failed for ' + slug + ': ' + res.getResponseCode() + ' ' + res.getContentText().slice(0, 300));
    return ok;
  } catch (e) { console.warn('GitHub publish failed for ' + slug + ': ' + e); return false; }
}
// Run once after saving the token (and any time you like). Copies every page to GitHub.
function publishAllPages() {
  if (!PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN')) throw new Error('Add the Script property GITHUB_TOKEN first (Project Settings ▸ Script properties).');
  var done = [], failed = [];
  readTable_(TAB.pages, PAGE_COLS).rows.forEach(function (p) { if (p.slug) (publishPage_(p.slug) ? done : failed).push(p.slug); });
  var msg = 'Published: ' + (done.join(', ') || 'none') + (failed.length ? '  ·  Failed: ' + failed.join(', ') + ' (check the token)' : '');
  console.log(msg);
  return msg;
}

function testNotification() {
  notify_([CFG.ADMIN_NAME], CFG.APP_NAME + ' test', 'Notifications are working.', link_(''));
  SpreadsheetApp.getActive().toast('Test sent to ' + CFG.ADMIN_NAME + '. It arrives within a few seconds if notifications are on.');
}

// ─────────────────────────── setup ───────────────────────────
function setup() {
  var ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(CFG.TIMEZONE);
  var pages = sheet_(TAB.pages, PAGE_COLS), leads = sheet_(TAB.leads, LEAD_COLS), users = sheet_(TAB.users, USER_COLS);
  leads.getRange('A:A').setNumberFormat('@');
  leads.getRange(1, hmap_(leads).mobile + 1, leads.getMaxRows(), 1).setNumberFormat('@');
  if (!findUser_(CFG.ADMIN_NAME)) {
    appendRow_(readTable_(TAB.users, USER_COLS), { name: CFG.ADMIN_NAME, role: 'Admin', pages: 'ALL', active: true });
    USERS_ = null;
  }
  var um = hmap_(users);
  [um.pinHash, um.pinSalt].forEach(function (c) { users.hideColumns(c + 1); });
  imageFolder_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['tick', 'morningSummary'].indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  ScriptApp.newTrigger('morningSummary').timeBased().atHour(10).nearMinute(0).everyDays(1).inTimezone(CFG.TIMEZONE).create();
  var first = ss.getSheetByName('Sheet1'); if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);
  try { ss.toast('Lead Studio is set up. Next: Deploy ▸ New deployment ▸ Web app.'); } catch (e) {}
}

// ─────────────────────────── users & sessions ───────────────────────────
var USERS_ = null;
function readUsers_() {
  if (USERS_) return USERS_;
  USERS_ = readTable_(TAB.users, USER_COLS).rows.filter(function (u) { return String(u.name || '').trim(); }).map(function (u) {
    return {
      _row: u._row, name: String(u.name).trim(), role: String(u.role || '').trim() === 'Admin' ? 'Admin' : 'Member',
      team: String(u.team || ''), email: String(u.email || '').trim(),
      pages: String(u.pages || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(String),
      active: u.active === '' || isTrue_(u.active), pinHash: String(u.pinHash || ''), pinSalt: String(u.pinSalt || ''), photo: String(u.photo || '')
    };
  });
  return USERS_;
}
function findUser_(name) {
  var n = String(name || '').trim().toLowerCase(); if (!n) return null;
  return readUsers_().filter(function (u) { return u.name.toLowerCase() === n; })[0] || null;
}
function writeUser_(u, patch) { writeRow_(readTable_(TAB.users, USER_COLS), u._row, patch); USERS_ = null; }
function savePin_(u, pin) { var salt = Utilities.getUuid(); writeUser_(u, { pinHash: hash_(salt, pin), pinSalt: salt, pinSetAt: new Date() }); }
function hash_(salt, pin) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join('');
}
function startSession_(u) {
  var props = PropertiesService.getScriptProperties(), now = Date.now();
  var all = props.getProperties();
  Object.keys(all).forEach(function (k) { if (k.indexOf('S_') === 0) { try { if (JSON.parse(all[k]).exp < now) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); } } });
  var token = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  props.setProperty('S_' + token, JSON.stringify({ name: u.name, exp: now + CFG.SESSION_DAYS * 864e5 }));
  return { token: token, name: u.name };
}
function auth_(token) {
  if (!token) throw new Error('SIGNED_OUT');
  var raw = PropertiesService.getScriptProperties().getProperty('S_' + token); if (!raw) throw new Error('SIGNED_OUT');
  var s = JSON.parse(raw); if (s.exp < Date.now()) throw new Error('SIGNED_OUT');
  var u = findUser_(s.name); if (!u || !u.active) throw new Error('SIGNED_OUT');
  return u;
}
function admin_(token) { var u = auth_(token); if (u.role !== 'Admin') throw new Error('Only the admin can do that'); return u; }
function endSessions_(name) {
  var props = PropertiesService.getScriptProperties(), all = props.getProperties();
  Object.keys(all).forEach(function (k) { if (k.indexOf('S_') === 0) { try { if (JSON.parse(all[k]).name === name) props.deleteProperty(k); } catch (e) {} } });
}

// ─────────────────────────── sheet helpers ───────────────────────────
function sheet_(name, cols) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, cols.length).setValues([cols.map(function (c) { return c[1]; })]).setFontWeight('bold');
    sh.setFrozenRows(1);
    return sh;
  }
  var hdr = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (x) { return String(x).trim(); });
  cols.forEach(function (c) { if (hdr.indexOf(c[1]) < 0) { sh.getRange(1, hdr.length + 1).setValue(c[1]).setFontWeight('bold'); hdr.push(c[1]); } });
  return sh;
}
function hmap_(sh, cols) {
  cols = cols || PAGE_COLS.concat(LEAD_COLS, USER_COLS);
  var hdr = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(function (x) { return String(x).trim().toLowerCase(); });
  var m = {};
  cols.forEach(function (c) { var i = hdr.indexOf(c[1].toLowerCase()); if (i >= 0 && m[c[0]] === undefined) m[c[0]] = i; });
  return m;
}
function readTable_(name, cols) {
  var sh = sheet_(name, cols), map = hmap_(sh, cols), last = sh.getLastRow(), width = sh.getLastColumn();
  var vals = last > 1 ? sh.getRange(2, 1, last - 1, width).getValues() : [];
  var rows = vals.map(function (v, i) {
    var o = { _row: i + 2 };
    cols.forEach(function (c) { o[c[0]] = map[c[0]] === undefined ? '' : v[map[c[0]]]; });
    if (typeof o.slug === 'string') o.slug = o.slug.trim().toLowerCase();
    if (typeof o.page === 'string') o.page = o.page.trim().toLowerCase();
    if (o.id !== undefined) o.id = String(o.id).trim();
    return o;
  });
  return { sh: sh, map: map, cols: cols, rows: rows, width: width };
}
function writeRow_(t, row, patch) {
  Object.keys(patch).forEach(function (k) { if (t.map[k] !== undefined) t.sh.getRange(row, t.map[k] + 1).setValue(patch[k]); });
}
function appendRow_(t, obj) {
  var width = Math.max(t.width, Object.keys(t.map).reduce(function (a, k) { return Math.max(a, t.map[k] + 1); }, 1));
  var row = []; for (var i = 0; i < width; i++) row.push('');
  Object.keys(obj).forEach(function (k) { if (t.map[k] !== undefined) row[t.map[k]] = obj[k]; });
  t.sh.appendRow(row);
}

// ─────────────────────────── small helpers ───────────────────────────
function prop_(k) { return PropertiesService.getScriptProperties().getProperty(k); }
function slug_(s) { return String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
function isTrue_(v) { return v === true || /^(true|yes|y|1)$/i.test(String(v).trim()); }
function asDate_(v) {
  if (!v) return null;
  if (Object.prototype.toString.call(v) === '[object Date]') return isNaN(v.getTime()) ? null : v;
  var s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  var d = new Date(s); return isNaN(d.getTime()) ? null : d;
}
function iso_(v) { var d = asDate_(v); return d ? d.toISOString() : ''; }
function dayKey_(d) { return d ? Utilities.formatDate(d, CFG.TIMEZONE, 'yyyy-MM-dd') : ''; }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
