/* Kanon Money: private money manager.
   Two completely separate books (BDT and MYR). Each starts with a fund (capital),
   then income and expense entries. Balance = fund + income - expense.
   Data lives in Supabase (table money_entries); the row-level policy lets only
   the signed-in admin account read or write its own rows. */
(function () {
  'use strict';
  var SB_URL = 'https://tromntklbkuysrrwwqgv.supabase.co';
  var KEY = 'sb_publishable_KD4-nVBgMLwRZN9xC82Atw_ieCIziXU';
  var ADMIN = 'ahmedkanon1994@gmail.com';
  var SKEY = 'money.session';

  var BOOKS = {
    BDT: { name: 'Bangladesh', short: 'BDT', sym: '৳', locale: 'en-IN', dec: 0 },
    MYR: { name: 'Malaysia', short: 'RM', sym: 'RM', locale: 'en-MY', dec: 2 }
  };
  var KINDS = { expense: 'Expense', income: 'Income', capital: 'Fund' };
  var CATS = {
    expense: ['Food', 'Groceries', 'Rent', 'Transport', 'Bills', 'Mobile & Internet', 'Shopping', 'Family', 'Health', 'Education', 'Business', 'Salary paid', 'Travel', 'Gift & Charity', 'Other'],
    income: ['Salary', 'Business', 'Commission', 'Rent received', 'Investment', 'Gift', 'Other'],
    capital: ['Opening fund', 'Added fund', 'Loan received', 'Other']
  };

  /* line icons (24px grid, stroke) */
  var IC = {
    plus: 'M12 5v14M5 12h14',
    income: 'M17 7 7 17M17 17H7V7',
    expense: 'M7 17 17 7M7 7h10v10',
    fund: 'M20 12V8H6a2 2 0 0 1 0-4h12v4M4 6v12a2 2 0 0 0 2 2h14v-4M18 12a2 2 0 0 0 0 4h4v-4z',
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    more: 'M4 7h16M4 12h16M4 17h16',
    left: 'm15 18-6-6 6-6', right: 'm9 18 6-6-6-6',
    download: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
    refresh: 'M21 4v6h-6M3 20v-6h6M5.5 9a8 8 0 0 1 13.2-3L21 10M3 14l2.3 4A8 8 0 0 0 18.5 15',
    logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    trash: 'M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2',
    close: 'M18 6 6 18M6 6l12 12',
    share: 'M12 3v12M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7',
    eye: 'M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'
  };
  var NS = 'http://www.w3.org/2000/svg';
  function icon(name, size) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size || 20); s.setAttribute('height', size || 20);
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(NS, 'path'); p.setAttribute('d', IC[name]); s.append(p);
    return s;
  }
  var KIND_ICON = { income: 'income', expense: 'expense', capital: 'fund' };

  /* ---------- small helpers ---------- */
  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function h(tag, attrs) {
    var el = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      (Array.isArray(c) ? c : [c]).forEach(function (x) { if (x != null && x !== false) el.append(x.nodeType ? x : String(x)); });
    }
    return el;
  }
  function pad(n) { return String(n).padStart(2, '0'); }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function today() { return iso(new Date()); }
  function yesterday() { var d = new Date(); d.setDate(d.getDate() - 1); return iso(d); }
  function monthStart(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
  function money(n, book) {
    var b = BOOKS[book], v = Math.abs(Number(n) || 0);
    return b.sym + ' ' + v.toLocaleString(b.locale, { minimumFractionDigits: b.dec, maximumFractionDigits: 2 });
  }
  function signed(n, book) { return (n < 0 ? '−' : '') + money(n, book); }
  function parseAmount(s) {
    var v = Number(String(s || '').replace(/[,\s৳RMrm]/g, ''));
    return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
  }
  function greeting() { var hr = new Date().getHours(); return hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening'; }

  /* ---------- auth + data (Supabase REST, no SDK) ---------- */
  var session = null;
  try { session = JSON.parse(ls(SKEY) || 'null'); } catch (e) { session = null; }

  function saveSession(s) { session = s; ls(SKEY, s ? JSON.stringify(s) : null); }
  function tokens(d) { return { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + (d.expires_in || 3600) * 1000 - 30000, email: (d.user && d.user.email) || '' }; }

  function auth(path, body) {
    return fetch(SB_URL + '/auth/v1/' + path, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok) { var e = new Error(d.msg || d.error_description || d.message || ('HTTP ' + r.status)); e.code = d.error_code || d.error || ('auth/' + r.status); throw e; }
          return d;
        });
      });
  }
  function token() {
    if (!session) return Promise.reject(Object.assign(new Error('Signed out'), { code: 'signed-out' }));
    if (Date.now() < session.expires_at) return Promise.resolve(session.access_token);
    return auth('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
      .then(function (d) { saveSession(tokens(d)); return session.access_token; })
      .catch(function (e) { if (navigator.onLine) { saveSession(null); e.code = 'signed-out'; } throw e; });
  }
  function rest(path, opts) {
    opts = opts || {};
    return token().then(function (t) {
      var headers = Object.assign({ apikey: KEY, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, opts.headers || {});
      return fetch(SB_URL + '/rest/v1/' + path, { method: opts.method || 'GET', headers: headers, body: opts.body, cache: 'no-store' });
    }).then(function (r) {
      return r.text().then(function (txt) {
        if (r.status === 401) { saveSession(null); var e = new Error('Session expired'); e.code = 'signed-out'; throw e; }
        if (!r.ok) { var e2 = new Error('HTTP ' + r.status + ' ' + txt.slice(0, 160)); e2.code = 'http-' + r.status; throw e2; }
        return txt ? JSON.parse(txt) : null;
      });
    });
  }
  function rpc(name, args) { return rest('rpc/' + name, { method: 'POST', body: JSON.stringify(args) }); }

  /* totals for the last N days, counting today */
  var PERIODS = { '1': ['Today', 'Today'], '3': ['3 days', 'Last 3 days'], '7': ['1 week', 'Last 7 days'], '30': ['1 month', 'Last 30 days'] };
  function daysAgo(n) { var d = new Date(); d.setDate(d.getDate() - n); return iso(d); }

  /* ---------- state ---------- */
  var S = {
    book: BOOKS[ls('money.book')] ? ls('money.book') : 'BDT',
    month: monthStart(new Date()),
    tab: 'home',
    period: PERIODS[ls('money.period')] ? ls('money.period') : '1',
    entries: [], recent: [], summary: { capital: 0, income: 0, expense: 0 }, monthly: [],
    loaded: false, offline: false
  };
  var app = document.getElementById('app');
  var els = {};

  /* ---------- login ---------- */
  function showLogin(msg) {
    var email = h('input', { type: 'email', autocomplete: 'username', value: ADMIN, required: true, autocapitalize: 'off' });
    var pass = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Enter your password', required: true });
    var eye = h('button', { type: 'button', class: 'eye', 'aria-label': 'Show password', onclick: function () { pass.type = pass.type === 'password' ? 'text' : 'password'; } }, icon('eye', 18));
    var err = h('p', { class: 'err', role: 'alert' }, msg || '');
    var btn = h('button', { class: 'btn primary', type: 'submit' }, 'Sign in');
    var form = h('form', { onsubmit: function (e) {
      e.preventDefault(); err.textContent = ''; btn.disabled = true; btn.textContent = 'Signing in…';
      auth('token?grant_type=password', { email: email.value.trim(), password: pass.value })
        .then(function (d) {
          var s = tokens(d);
          if (String(s.email).toLowerCase() !== ADMIN) { err.textContent = 'This account cannot use Money.'; return; }
          saveSession(s); pass.value = ''; showApp();
        })
        .catch(function (e) {
          var c = String(e.code || '');
          err.textContent = /invalid|credential/.test(c) ? 'Wrong email or password.' : /rate|too-many/.test(c) ? 'Too many attempts. Please wait a few minutes.' : navigator.onLine ? 'Could not sign in. Please try again.' : 'No internet connection.';
        })
        .then(function () { btn.disabled = false; btn.textContent = 'Sign in'; });
    } },
      h('label', { class: 'field' }, h('span', {}, 'Email'), email),
      h('label', { class: 'field' }, h('span', {}, 'Password'), h('div', { class: 'pw' }, pass, eye)),
      err, btn);
    app.replaceChildren(h('main', { class: 'login' },
      h('div', { class: 'logo', 'aria-hidden': 'true' }),
      h('h1', {}, 'Kanon Money'),
      h('p', { class: 'sub' }, 'Your private BDT and RM accounts, in one place.'),
      form,
      h('p', { class: 'lock' }, 'Private · Only you can see your data')));
    setTimeout(function () { pass.focus(); }, 50);
  }

  /* ---------- main screen ---------- */
  function showApp() {
    els = {};
    els.bal = h('div', { class: 'big' }, '…');
    els.balLabel = h('small', {}, '');
    els.cap = h('b', {}, '…'); els.inc = h('b', {}, '…'); els.exp = h('b', {}, '…');
    els.books = h('div', { class: 'books', role: 'tablist', 'aria-label': 'Book' }, Object.keys(BOOKS).map(function (k) {
      return h('button', { type: 'button', role: 'tab', 'data-book': k, onclick: function () { setBook(k); } },
        h('b', {}, BOOKS[k].sym), h('span', {}, BOOKS[k].name));
    }));
    els.mlabel = h('b', {}, '');
    els.next = h('button', { type: 'button', class: 'nav', 'aria-label': 'Next month', onclick: function () { setMonth(1); } }, icon('right'));
    els.mIn = h('b', { class: 'pos' }, ''); els.mOut = h('b', { class: 'neg' }, ''); els.mNet = h('b', {}, '');
    els.pseg = h('div', { class: 'seg pseg', role: 'tablist', 'aria-label': 'Period' }, Object.keys(PERIODS).map(function (k) {
      return h('button', { type: 'button', role: 'tab', 'data-p': k, onclick: function () { S.period = k; ls('money.period', k); paintPeriod(); } }, PERIODS[k][0]);
    }));
    els.pIn = h('b', {}, '…'); els.pOut = h('b', {}, '…'); els.pNet = h('b', {}, '…'); els.pRange = h('small', {}, '');
    els.view = h('section', { class: 'view' });
    els.home = h('div', {});
    els.tabbar = h('nav', { class: 'tabbar' },
      tabBtn('home', 'home', 'Home'), tabBtn('reports', 'chart', 'Reports'), tabBtn('more', 'more', 'Menu'));
    els.back = h('div', { class: 'back', onclick: function (e) { if (e.target === els.back) closeSheet(); } });

    app.replaceChildren(
      h('div', { class: 'wrap' },
        h('header', { class: 'top' },
          h('div', {}, h('small', {}, greeting() + ', Kanon'), h('b', {}, 'Money'))),
        els.books,
        h('section', { class: 'balance' },
          els.balLabel, els.bal,
          h('div', { class: 'trio' },
            h('div', {}, h('span', {}, 'Fund'), els.cap),
            h('div', {}, h('span', {}, 'Income'), els.inc),
            h('div', {}, h('span', {}, 'Expense'), els.exp))),
        h('div', { class: 'quick' },
          quickBtn('income', 'Income'), quickBtn('expense', 'Expense'), quickBtn('capital', 'Add fund')),
        installHint(),
        h('section', { class: 'period' },
          h('div', { class: 'phead' }, h('b', {}, 'Summary'), els.pRange),
          els.pseg,
          h('div', { class: 'ptiles' },
            h('div', { class: 'pt in' }, h('span', {}, icon('income', 16), 'Income'), els.pIn),
            h('div', { class: 'pt out' }, h('span', {}, icon('expense', 16), 'Expense'), els.pOut)),
          h('div', { class: 'pnet' }, h('span', {}, 'Net (income − expense)'), els.pNet)),
        h('div', { class: 'month' },
          h('button', { type: 'button', class: 'nav', 'aria-label': 'Previous month', onclick: function () { setMonth(-1); } }, icon('left')),
          els.mlabel, els.next),
        h('div', { class: 'mstats' },
          h('div', {}, h('span', {}, 'In'), els.mIn), h('div', {}, h('span', {}, 'Out'), els.mOut), h('div', {}, h('span', {}, 'Net'), els.mNet)),
        els.view),
      els.tabbar,
      els.back);
    paintChrome();
    load();
  }
  function tabBtn(t, ic, label) {
    return h('button', { type: 'button', 'data-tab': t, onclick: function () { t === 'more' ? openMenu() : setTab(t); } }, icon(ic, 22), h('span', {}, label));
  }
  function quickBtn(kind, label) {
    return h('button', { type: 'button', class: 'qb ' + kind, onclick: function () { openEntry(null, kind); } },
      h('i', {}, icon(KIND_ICON[kind], 18)), h('span', {}, label));
  }
  function installHint() {
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var standalone = window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    if (!ios || standalone || ls('money.hint') === 'off') return null;
    var card = h('div', { class: 'hint' },
      h('span', { class: 'hi' }, icon('share', 18)),
      h('p', {}, h('b', {}, 'Install on iPhone'), 'Tap Share, then “Add to Home Screen”.'),
      h('button', { type: 'button', class: 'x', 'aria-label': 'Dismiss', onclick: function () { ls('money.hint', 'off'); card.remove(); } }, icon('close', 16)));
    return card;
  }

  function setBook(k) { if (S.book === k) return; S.book = k; ls('money.book', k); S.month = monthStart(new Date()); S.loaded = false; paintChrome(); paintView(); load(); }
  function setTab(t) { S.tab = t; paintChrome(); paintView(); window.scrollTo(0, 0); }
  function setMonth(n) {
    var next = addMonths(S.month, n);
    if (next > monthStart(new Date())) return;
    S.month = next; paintChrome(); load();
  }

  function paintChrome() {
    var b = BOOKS[S.book];
    els.balLabel.textContent = 'Balance · ' + b.name;
    Array.prototype.forEach.call(els.books.children, function (x) { var on = x.dataset.book === S.book; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    Array.prototype.forEach.call(els.tabbar.children, function (x) { x.classList.toggle('on', x.dataset.tab === S.tab); });
    var isNow = +S.month === +monthStart(new Date());
    els.mlabel.textContent = isNow ? 'This month' : S.month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    els.next.disabled = isNow;
  }

  function cacheKey() { return 'money.cache.' + S.book + '.' + iso(S.month); }

  function load() {
    var from = iso(S.month), to = iso(addMonths(S.month, 1));
    els.view.classList.add('loading');
    var book = S.book, month = from;
    Promise.all([
      rpc('money_summary', { p_book: book }),
      rest('money_entries?book=eq.' + book + '&entry_date=gte.' + from + '&entry_date=lt.' + to + '&select=id,kind,amount,category,note,entry_date&order=entry_date.desc,id.desc&limit=2000'),
      rpc('money_monthly', { p_book: book, p_months: 6 }),
      rest('money_entries?book=eq.' + book + '&kind=in.(income,expense)&entry_date=gte.' + daysAgo(29) + '&select=kind,amount,entry_date&limit=5000')
    ]).then(function (res) {
      if (book !== S.book || month !== iso(S.month)) return;
      S.summary = (res[0] && res[0][0]) || { capital: 0, income: 0, expense: 0 };
      S.entries = res[1] || []; S.monthly = res[2] || []; S.recent = res[3] || []; S.loaded = true; S.offline = false;
      ls(cacheKey(), JSON.stringify({ summary: S.summary, entries: S.entries, monthly: S.monthly, recent: S.recent }));
      paint();
    }).catch(function (e) {
      if (e.code === 'signed-out') { showLogin('Please sign in again.'); return; }
      var c = null; try { c = JSON.parse(ls(cacheKey()) || 'null'); } catch (x) { c = null; }
      if (c) { S.summary = c.summary; S.entries = c.entries; S.monthly = c.monthly; S.recent = c.recent || []; S.loaded = true; }
      S.offline = true; paint();
      toast(navigator.onLine ? 'Could not load data. Showing saved copy.' : 'Offline. Showing the last saved data.', true);
    }).then(function () { els.view.classList.remove('loading'); });
  }

  function paint() {
    var sm = S.summary, bal = Number(sm.capital) + Number(sm.income) - Number(sm.expense);
    els.bal.textContent = signed(bal, S.book); els.bal.classList.toggle('neg', bal < 0);
    els.cap.textContent = money(sm.capital, S.book); els.inc.textContent = money(sm.income, S.book); els.exp.textContent = money(sm.expense, S.book);
    var mi = 0, mo = 0;
    S.entries.forEach(function (x) { if (x.kind === 'income') mi += Number(x.amount); else if (x.kind === 'expense') mo += Number(x.amount); });
    els.mIn.textContent = money(mi, S.book); els.mOut.textContent = money(mo, S.book);
    els.mNet.textContent = (mi - mo > 0 ? '+' : '') + signed(mi - mo, S.book);
    els.mNet.className = mi - mo < 0 ? 'neg' : mi - mo > 0 ? 'pos' : '';
    paintPeriod();
    paintView();
  }

  function paintPeriod() {
    var n = Number(S.period), from = daysAgo(n - 1), to = today(), pi = 0, po = 0;
    Array.prototype.forEach.call(els.pseg.children, function (x) { var on = x.dataset.p === S.period; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    S.recent.forEach(function (x) {
      if (x.entry_date < from || x.entry_date > to) return;
      if (x.kind === 'income') pi += Number(x.amount); else if (x.kind === 'expense') po += Number(x.amount);
    });
    var fmt = function (s) { return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
    els.pRange.textContent = n === 1 ? fmt(to) : fmt(from) + ' – ' + fmt(to);
    els.pIn.textContent = money(pi, S.book); els.pOut.textContent = money(po, S.book);
    els.pNet.textContent = (pi - po > 0 ? '+' : '') + signed(pi - po, S.book);
    els.pNet.className = pi - po < 0 ? 'neg' : pi - po > 0 ? 'pos' : '';
  }

  function paintView() {
    if (!S.loaded) { els.view.replaceChildren(skeleton()); return; }
    var nothingYet = !Number(S.summary.capital) && !Number(S.summary.income) && !Number(S.summary.expense);
    if (nothingYet) { els.view.replaceChildren(startCard()); return; }
    els.view.replaceChildren(S.tab === 'reports' ? reports() : entriesList());
  }
  function skeleton() {
    return h('div', { class: 'list' }, [0, 1, 2].map(function () {
      return h('div', { class: 'row sk' }, h('span', { class: 'ic' }), h('span', { class: 'rt' }, h('i', {}), h('i', {})));
    }));
  }

  /* first-time: ask for the starting fund */
  function startCard() {
    var b = BOOKS[S.book];
    var amt = h('input', { inputmode: 'decimal', placeholder: '0', 'aria-label': 'Starting fund' });
    var btn = h('button', { class: 'btn primary', type: 'button' }, 'Save starting fund');
    btn.addEventListener('click', function () {
      var v = parseAmount(amt.value); if (!v) { amt.focus(); return; }
      btn.disabled = true;
      save(null, { kind: 'capital', amount: v, category: 'Opening fund', note: 'Starting fund', entry_date: today() })
        .catch(function () { toast('Could not save. Check your internet.', true); }).then(function () { btn.disabled = false; });
    });
    return h('div', { class: 'card start' },
      h('span', { class: 'step' }, 'Step 1 of 1'),
      h('h3', {}, 'Set up your ' + b.name + ' account'),
      h('p', {}, 'How much money do you have right now in ' + b.short + '? This is your starting fund. After this, just add income and expenses.'),
      h('label', { class: 'amount-in' }, h('span', {}, b.sym), amt), btn);
  }

  function entriesList() {
    if (!S.entries.length) return h('div', { class: 'empty' }, h('b', {}, 'No transactions this month'), h('span', {}, 'Use the Income or Expense button above to add one.'));
    var days = {}, order = [];
    S.entries.forEach(function (x) { if (!days[x.entry_date]) { days[x.entry_date] = []; order.push(x.entry_date); } days[x.entry_date].push(x); });
    return h('div', {}, h('h2', { class: 'sec' }, 'Transactions'), order.map(function (d) {
      var label = d === today() ? 'Today' : d === yesterday() ? 'Yesterday' : new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
      return h('div', { class: 'day' }, h('div', { class: 'dhead' }, label), h('div', { class: 'list' }, days[d].map(row)));
    }));
  }
  function row(x) {
    var cls = x.kind === 'expense' ? 'neg' : x.kind === 'income' ? 'pos' : 'cap';
    var sign = x.kind === 'expense' ? '−' : '+';
    return h('button', { class: 'row', type: 'button', onclick: function () { openEntry(x); } },
      h('span', { class: 'ic ' + x.kind }, icon(KIND_ICON[x.kind], 18)),
      h('span', { class: 'rt' }, h('b', {}, x.category || KINDS[x.kind]), h('small', {}, x.note || KINDS[x.kind])),
      h('span', { class: 'amt ' + cls }, sign + ' ' + money(x.amount, S.book)));
  }

  function reports() {
    var map = {}; S.monthly.forEach(function (m) { map[String(m.month).slice(0, 7)] = m; });
    var months = [], cur = monthStart(new Date());
    for (var i = 5; i >= 0; i--) months.push(addMonths(cur, -i));
    var max = 1;
    months.forEach(function (d) { var m = map[iso(d).slice(0, 7)]; if (m) max = Math.max(max, Number(m.income), Number(m.expense)); });
    var bars = h('div', { class: 'bars' }, months.map(function (d) {
      var m = map[iso(d).slice(0, 7)] || { income: 0, expense: 0 };
      return h('div', { class: 'bar', title: d.toLocaleDateString('en-GB', { month: 'long' }) + ': in ' + money(m.income, S.book) + ', out ' + money(m.expense, S.book) },
        h('div', { class: 'pair' },
          h('i', { class: 'in', style: 'height:' + (Number(m.income) / max * 100).toFixed(1) + '%' }),
          h('i', { class: 'out', style: 'height:' + (Number(m.expense) / max * 100).toFixed(1) + '%' })),
        h('small', {}, d.toLocaleDateString('en-GB', { month: 'short' })));
    }));
    var byCat = {}, total = 0;
    S.entries.forEach(function (x) { if (x.kind !== 'expense') return; var k = x.category || 'Other'; byCat[k] = (byCat[k] || 0) + Number(x.amount); total += Number(x.amount); });
    var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    return h('div', { class: 'rep' },
      h('h2', { class: 'sec' }, 'Reports'),
      h('div', { class: 'card' }, h('h3', {}, 'Income vs expense · last 6 months'), bars, h('div', { class: 'legend' }, h('span', {}, 'Income'), h('span', { class: 'o' }, 'Expense'))),
      h('div', { class: 'card mt' },
        h('h3', {}, 'Where the money went · ' + els.mlabel.textContent.toLowerCase()),
        cats.length ? cats.map(function (k) {
          var pct = total ? byCat[k] / total * 100 : 0;
          return h('div', { class: 'cat' },
            h('div', { class: 'top2' }, h('span', {}, k), h('span', {}, money(byCat[k], S.book), h('em', {}, pct.toFixed(0) + '%'))),
            h('div', { class: 'track' }, h('i', { style: 'width:' + pct.toFixed(1) + '%' })));
        }) : h('p', { class: 'muted' }, 'No expenses in this month.')));
  }

  /* ---------- add / edit sheet ---------- */
  // open/close can race (fast taps, app sent to background), so pending timers are always cancelled
  var sheetRaf = 0, sheetTimer = 0;
  function openSheet(node) {
    clearTimeout(sheetTimer); cancelAnimationFrame(sheetRaf);
    els.back.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true' }, h('div', { class: 'grab' }), node));
    sheetRaf = requestAnimationFrame(function () { els.back.classList.add('on'); });
  }
  function closeSheet() {
    cancelAnimationFrame(sheetRaf); clearTimeout(sheetTimer);
    els.back.classList.remove('on');
    sheetTimer = setTimeout(function () { if (!els.back.classList.contains('on')) els.back.replaceChildren(); }, 250);
  }
  function sheetHead(title, extra) {
    return h('div', { class: 'shead' }, h('h3', {}, title), extra || null,
      h('button', { type: 'button', class: 'x', 'aria-label': 'Close', onclick: closeSheet }, icon('close', 18)));
  }

  function openEntry(x, startKind) {
    if (S.offline && !navigator.onLine) { toast('You are offline. Connect to the internet to add or change entries.', true); return; }
    var b = BOOKS[S.book];
    var kind = x ? x.kind : (startKind || 'expense');
    var amt = h('input', { inputmode: 'decimal', placeholder: '0', value: x ? String(Number(x.amount)) : '', 'aria-label': 'Amount', autocomplete: 'off' });
    var category = x ? x.category : '';
    var date = h('input', { type: 'date', value: x ? x.entry_date : today(), max: today(), 'aria-label': 'Date' });
    var note = h('input', { maxlength: '500', placeholder: 'Add a note (optional)', 'aria-label': 'Note' }); note.value = x ? x.note : '';
    var err = h('p', { class: 'err', role: 'alert' });
    var chips = h('div', { class: 'chips' });
    var dchips = h('div', { class: 'chips dates' });
    var title = h('h3', {});
    var kinds = h('div', { class: 'seg' }, Object.keys(KINDS).map(function (k) {
      return h('button', { type: 'button', 'data-kind': k, onclick: function () { if (kind !== k && !x) category = ''; kind = k; paintKind(); } }, KINDS[k]);
    }));
    var amountBox = h('label', { class: 'amount-in' }, h('span', {}, b.sym), amt);
    function paintKind() {
      title.textContent = (x ? 'Edit ' : 'Add ') + KINDS[kind].toLowerCase();
      amountBox.className = 'amount-in ' + kind;
      Array.prototype.forEach.call(kinds.children, function (c) { c.classList.toggle('on', c.dataset.kind === kind); });
      var list = CATS[kind].slice();
      if (category && list.indexOf(category) < 0) list.unshift(category);
      chips.replaceChildren.apply(chips, list.map(function (c) {
        return h('button', { type: 'button', class: category === c ? 'on' : '', onclick: function () { category = category === c ? '' : c; paintKind(); } }, c);
      }));
      saveBtn.textContent = x ? 'Save changes' : 'Save ' + KINDS[kind].toLowerCase();
    }
    function paintDates() {
      var opts = [[today(), 'Today'], [yesterday(), 'Yesterday']];
      dchips.replaceChildren.apply(dchips, opts.map(function (o) {
        return h('button', { type: 'button', class: date.value === o[0] ? 'on' : '', onclick: function () { date.value = o[0]; paintDates(); } }, o[1]);
      }).concat([h('label', { class: 'dpick' + (opts.some(function (o) { return o[0] === date.value; }) ? '' : ' on') }, date)]));
    }
    date.addEventListener('change', paintDates);
    var saveBtn = h('button', { class: 'btn primary', type: 'button' }, '');
    saveBtn.addEventListener('click', function () {
      var v = parseAmount(amt.value);
      if (!v) { err.textContent = 'Please enter an amount.'; amt.focus(); return; }
      if (!date.value) { err.textContent = 'Please pick a date.'; return; }
      saveBtn.disabled = true; err.textContent = '';
      save(x, { kind: kind, amount: v, category: category || (kind === 'capital' ? 'Added fund' : 'Other'), note: note.value.trim(), entry_date: date.value })
        .then(closeSheet)
        .catch(function (e) { err.textContent = e.code === 'signed-out' ? 'Please sign in again.' : 'Could not save. Check your internet and try again.'; })
        .then(function () { saveBtn.disabled = false; });
    });
    var del = x ? h('button', { class: 'btn danger', type: 'button', onclick: function () {
      if (!confirm('Delete this entry? This cannot be undone.')) return;
      rest('money_entries?id=eq.' + Number(x.id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
        .then(function () { closeSheet(); toast('Entry deleted.'); load(); })
        .catch(function () { err.textContent = 'Could not delete. Try again.'; });
    } }, icon('trash', 18), 'Delete this entry') : null;
    paintKind(); paintDates();
    openSheet(h('div', { class: 'entry' },
      h('div', { class: 'shead' }, title, h('span', { class: 'tag' }, b.short),
        h('button', { type: 'button', class: 'x', 'aria-label': 'Close', onclick: closeSheet }, icon('close', 18))),
      kinds,
      amountBox,
      h('p', { class: 'lbl' }, 'Category'), chips,
      h('p', { class: 'lbl' }, 'Date'), dchips,
      h('label', { class: 'field' }, note),
      err,
      h('div', { class: 'actions' }, saveBtn),
      del));
    if (!x) setTimeout(function () { amt.focus(); }, 300);
  }

  function save(x, row) {
    var body = Object.assign({ book: S.book }, row);
    var req = x
      ? rest('money_entries?id=eq.' + Number(x.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(Object.assign(body, { updated_at: new Date().toISOString() })) })
      : rest('money_entries', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
    return req.then(function () {
      toast(x ? 'Changes saved.' : (KINDS[row.kind] + ' saved · ' + money(row.amount, S.book)));
      var d = new Date(row.entry_date + 'T00:00:00');
      S.month = monthStart(d); paintChrome(); load();
    }).catch(function (e) {
      if (e.code === 'signed-out') showLogin('Please sign in again.');
      throw e;
    });
  }

  /* ---------- menu: export, refresh, sign out ---------- */
  function menuItem(ic, label, sub, fn, cls) {
    return h('button', { type: 'button', class: 'mi' + (cls ? ' ' + cls : ''), onclick: function () { closeSheet(); fn(); } },
      h('span', { class: 'mic' }, icon(ic, 18)), h('span', { class: 'rt' }, h('b', {}, label), sub ? h('small', {}, sub) : null));
  }
  function openMenu() {
    openSheet(h('div', { class: 'menu' },
      sheetHead('Menu'),
      h('div', { class: 'list' },
        menuItem('download', 'Download ' + BOOKS[S.book].name + ' records', 'Excel / CSV file · keep as a backup', exportCsv),
        menuItem('refresh', 'Refresh', 'Load the latest data', load)),
      h('div', { class: 'list mt' }, menuItem('logout', 'Sign out', session ? session.email : '', signOut, 'danger')),
      h('p', { class: 'muted center' }, 'Kanon Money · Data stored securely online')));
  }

  function exportCsv() {
    var book = S.book, all = [];
    function page(from) {
      return rest('money_entries?book=eq.' + book + '&select=entry_date,kind,category,amount,note&order=entry_date.asc,id.asc', { headers: { Range: from + '-' + (from + 999), 'Range-Unit': 'items' } })
        .then(function (rows) { all = all.concat(rows || []); if (rows && rows.length === 1000) return page(from + 1000); });
    }
    toast('Preparing download…');
    page(0).then(function () {
      var q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      var lines = ['Date,Type,Category,Amount (' + BOOKS[book].short + '),Note'].concat(all.map(function (r) { return [r.entry_date, KINDS[r.kind], r.category, Number(r.amount).toFixed(2), r.note].map(q).join(','); }));
      var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      var a = h('a', { href: URL.createObjectURL(blob), download: 'money-' + book + '-' + today() + '.csv' });
      document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      toast('Downloaded ' + all.length + ' entries.');
    }).catch(function () { toast('Download failed. Check your internet.', true); });
  }

  function signOut() {
    var s = session;
    if (s) fetch(SB_URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + s.access_token } }).catch(function () {});
    saveSession(null);
    try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('money.cache.') === 0) localStorage.removeItem(k); }); } catch (e) {}
    showLogin('');
  }

  var toastTimer = null;
  function toast(msg, isErr) {
    var t = document.querySelector('.banner');
    if (!t) { t = h('div', { class: 'banner', role: 'status' }); document.body.append(t); }
    t.textContent = msg; t.className = 'banner' + (isErr ? ' err' : ''); t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, isErr ? 4500 : 2500);
  }

  window.addEventListener('online', function () { if (session && S.offline) load(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});

  if (session && String(session.email).toLowerCase() === ADMIN) showApp(); else showLogin('');
})();
