/* Kanon Money: private money manager.
   Two completely separate books (BDT and MYR). Each starts with capital (fund),
   then income and expense entries. Balance = capital + income - expense.
   Data lives in Supabase (table money_entries); the row-level policy lets only
   the signed-in admin account read or write its own rows. */
(function () {
  'use strict';
  var SB_URL = 'https://tromntklbkuysrrwwqgv.supabase.co';
  var KEY = 'sb_publishable_KD4-nVBgMLwRZN9xC82Atw_ieCIziXU';
  var ADMIN = 'ahmedkanon1994@gmail.com';
  var SKEY = 'money.session';

  var BOOKS = {
    BDT: { name: 'Bangladesh', flag: '🇧🇩', sym: '৳', locale: 'en-IN', dec: 0 },
    MYR: { name: 'Malaysia', flag: '🇲🇾', sym: 'RM', locale: 'en-MY', dec: 2 }
  };
  var KINDS = { expense: 'Expense', income: 'Income', capital: 'Capital' };
  var CATS = {
    expense: ['Food', 'Groceries', 'Rent', 'Transport', 'Bills', 'Mobile & Internet', 'Shopping', 'Family', 'Health', 'Education', 'Business', 'Salary paid', 'Travel', 'Gift & Charity', 'Other'],
    income: ['Salary', 'Business', 'Commission', 'Rent received', 'Investment', 'Gift', 'Other'],
    capital: ['Opening fund', 'Added fund', 'Loan received', 'Other']
  };
  var ICONS = {
    'Food': '🍽', 'Groceries': '🛒', 'Rent': '🏠', 'Transport': '🚗', 'Bills': '🧾', 'Mobile & Internet': '📶', 'Shopping': '🛍',
    'Family': '👨‍👩‍👧', 'Health': '💊', 'Education': '🎓', 'Business': '💼', 'Salary paid': '👷', 'Travel': '✈️', 'Gift & Charity': '🎁',
    'Salary': '💰', 'Commission': '🤝', 'Rent received': '🏘', 'Investment': '📈', 'Gift': '🎁',
    'Opening fund': '🏦', 'Added fund': '➕', 'Loan received': '🧾', 'Other': '•'
  };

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
  function monthStart(d) { return new Date(d.getFullYear(), d.getMonth(), 1); }
  function addMonths(d, n) { return new Date(d.getFullYear(), d.getMonth() + n, 1); }
  function money(n, book) {
    var b = BOOKS[book], v = Math.abs(Number(n) || 0);
    return b.sym + ' ' + v.toLocaleString(b.locale, { minimumFractionDigits: b.dec, maximumFractionDigits: 2 });
  }
  function signed(n, book) { return (n < 0 ? '-' : '') + money(n, book); }
  function parseAmount(s) {
    var v = Number(String(s || '').replace(/[,\s৳RMrm]/g, ''));
    return isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0;
  }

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

  /* ---------- state ---------- */
  var S = {
    book: BOOKS[ls('money.book')] ? ls('money.book') : 'BDT',
    month: monthStart(new Date()),
    tab: 'entries',
    entries: [], summary: { capital: 0, income: 0, expense: 0 }, monthly: [],
    loaded: false, offline: false
  };
  var app = document.getElementById('app');
  var els = {};

  /* ---------- login ---------- */
  function showLogin(msg) {
    var email = h('input', { type: 'email', autocomplete: 'username', value: ADMIN, required: true });
    var pass = h('input', { type: 'password', autocomplete: 'current-password', placeholder: 'Password', required: true });
    var err = h('p', { class: 'err' }, msg || '');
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
      h('label', { class: 'field' }, h('span', {}, 'Password'), pass),
      err, btn);
    app.replaceChildren(h('main', { class: 'login' }, h('div', { class: 'logo', 'aria-hidden': 'true' }), h('h1', {}, 'Money'), h('p', {}, 'Private money manager · BDT and RM'), form));
    setTimeout(function () { pass.focus(); }, 50);
  }

  /* ---------- main screen ---------- */
  function showApp() {
    els = {};
    els.bal = h('div', { class: 'big' }, '…');
    els.cap = h('b', { class: 'c' }, '…'); els.inc = h('b', { class: 'i' }, '…'); els.exp = h('b', { class: 'e' }, '…');
    els.bookName = h('small', {}, '');
    els.books = h('div', { class: 'seg books', role: 'tablist' }, Object.keys(BOOKS).map(function (k) {
      return h('button', { type: 'button', 'data-book': k, onclick: function () { setBook(k); } }, BOOKS[k].flag + ' ' + BOOKS[k].name + ' · ' + BOOKS[k].sym);
    }));
    els.mlabel = h('b', {}, ''); els.mnet = h('small', {}, '');
    els.tabs = h('div', { class: 'seg tabs', role: 'tablist' },
      h('button', { type: 'button', 'data-tab': 'entries', onclick: function () { setTab('entries'); } }, 'Entries'),
      h('button', { type: 'button', 'data-tab': 'reports', onclick: function () { setTab('reports'); } }, 'Reports'));
    els.view = h('section', {});
    els.back = h('div', { class: 'back', onclick: function (e) { if (e.target === els.back) closeSheet(); } });

    app.replaceChildren(
      h('div', { class: 'wrap' },
        h('header', { class: 'top' }, h('div', {}, h('b', {}, 'Money'), els.bookName), h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Menu', onclick: openMenu }, '⋯')),
        els.books,
        h('section', { class: 'card balance' }, h('small', {}, 'Current balance'), els.bal,
          h('div', { class: 'trio' }, h('div', {}, h('span', {}, 'Capital'), els.cap), h('div', {}, h('span', {}, 'Total income'), els.inc), h('div', {}, h('span', {}, 'Total expense'), els.exp))),
        h('div', { class: 'month' },
          h('button', { type: 'button', 'aria-label': 'Previous month', onclick: function () { setMonth(-1); } }, '‹'),
          h('div', {}, els.mlabel, els.mnet),
          h('button', { type: 'button', 'aria-label': 'Next month', onclick: function () { setMonth(1); } }, '›')),
        els.tabs, els.view),
      h('button', { class: 'fab', type: 'button', 'aria-label': 'Add entry', onclick: function () { openEntry(null); } }, '+'),
      els.back);
    paintChrome();
    load();
  }

  function setBook(k) { if (S.book === k) return; S.book = k; ls('money.book', k); S.month = monthStart(new Date()); paintChrome(); load(); }
  function setTab(t) { S.tab = t; paintChrome(); paintView(); }
  function setMonth(n) {
    var next = addMonths(S.month, n);
    if (next > monthStart(new Date())) return;
    S.month = next; paintChrome(); load();
  }

  function paintChrome() {
    var b = BOOKS[S.book];
    els.bookName.textContent = b.flag + ' ' + b.name + ' book (' + b.sym + ')';
    Array.prototype.forEach.call(els.books.children, function (x) { x.classList.toggle('on', x.dataset.book === S.book); });
    Array.prototype.forEach.call(els.tabs.children, function (x) { x.classList.toggle('on', x.dataset.tab === S.tab); });
    els.mlabel.textContent = S.month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  }

  function cacheKey() { return 'money.cache.' + S.book + '.' + iso(S.month); }

  function load() {
    var from = iso(S.month), to = iso(addMonths(S.month, 1));
    els.view.classList.add('loading');
    var book = S.book, month = from;
    Promise.all([
      rpc('money_summary', { p_book: book }),
      rest('money_entries?book=eq.' + book + '&entry_date=gte.' + from + '&entry_date=lt.' + to + '&select=id,kind,amount,category,note,entry_date&order=entry_date.desc,id.desc&limit=2000'),
      rpc('money_monthly', { p_book: book, p_months: 6 })
    ]).then(function (res) {
      if (book !== S.book || month !== iso(S.month)) return;
      S.summary = (res[0] && res[0][0]) || { capital: 0, income: 0, expense: 0 };
      S.entries = res[1] || []; S.monthly = res[2] || []; S.loaded = true; S.offline = false;
      ls(cacheKey(), JSON.stringify({ summary: S.summary, entries: S.entries, monthly: S.monthly }));
      paint();
    }).catch(function (e) {
      if (e.code === 'signed-out') { showLogin('Please sign in again.'); return; }
      var c = null; try { c = JSON.parse(ls(cacheKey()) || 'null'); } catch (x) { c = null; }
      if (c) { S.summary = c.summary; S.entries = c.entries; S.monthly = c.monthly; S.loaded = true; }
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
    els.mnet.textContent = 'In ' + money(mi, S.book) + ' · Out ' + money(mo, S.book);
    paintView();
  }

  function paintView() {
    if (!S.loaded) { els.view.replaceChildren(h('p', { class: 'empty' }, 'Loading…')); return; }
    var nothingYet = !Number(S.summary.capital) && !Number(S.summary.income) && !Number(S.summary.expense);
    if (nothingYet) { els.view.replaceChildren(startCard()); return; }
    els.view.replaceChildren(S.tab === 'reports' ? reports() : entriesList());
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
        .catch(function () {}).then(function () { btn.disabled = false; });
    });
    return h('div', { class: 'card start' },
      h('h3', {}, b.flag + ' Start your ' + b.name + ' book'),
      h('p', {}, 'How much money (capital / fund) do you have right now in ' + b.sym + '? This is the starting balance. After this you add income and expenses.'),
      h('label', { class: 'amount-in' }, h('span', {}, b.sym), amt), btn);
  }

  function entriesList() {
    if (!S.entries.length) return h('p', { class: 'empty' }, h('b', {}, 'No entries this month'), 'Tap + to add income, expense or capital.');
    var days = {}, order = [];
    S.entries.forEach(function (x) { if (!days[x.entry_date]) { days[x.entry_date] = []; order.push(x.entry_date); } days[x.entry_date].push(x); });
    return h('div', {}, order.map(function (d) {
      var net = 0;
      days[d].forEach(function (x) { net += x.kind === 'expense' ? -Number(x.amount) : x.kind === 'income' ? Number(x.amount) : 0; });
      var label = new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
      return h('div', { class: 'day' },
        h('div', { class: 'dhead' }, h('span', {}, d === today() ? 'Today' : label), h('span', {}, net ? (net > 0 ? '+' : '-') + money(net, S.book) : '')),
        h('div', { class: 'list' }, days[d].map(row)));
    }));
  }
  function row(x) {
    var cls = x.kind === 'expense' ? 'neg' : x.kind === 'income' ? 'pos' : 'cap';
    var sign = x.kind === 'expense' ? '-' : '+';
    return h('button', { class: 'row', type: 'button', onclick: function () { openEntry(x); } },
      h('span', { class: 'ic', 'aria-hidden': 'true' }, ICONS[x.category] || (x.kind === 'capital' ? '🏦' : x.kind === 'income' ? '💰' : '💸')),
      h('span', { class: 'rt' }, h('b', {}, x.category || KINDS[x.kind]), h('small', {}, x.note || KINDS[x.kind])),
      h('span', { class: 'amt ' + cls }, sign + money(x.amount, S.book)));
  }

  function reports() {
    // last 6 months, income vs expense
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
    // this month's spending by category
    var byCat = {}, total = 0;
    S.entries.forEach(function (x) { if (x.kind !== 'expense') return; var k = x.category || 'Other'; byCat[k] = (byCat[k] || 0) + Number(x.amount); total += Number(x.amount); });
    var cats = Object.keys(byCat).sort(function (a, b) { return byCat[b] - byCat[a]; });
    var mi = 0, mc = 0;
    S.entries.forEach(function (x) { if (x.kind === 'income') mi += Number(x.amount); if (x.kind === 'capital') mc += Number(x.amount); });
    return h('div', { class: 'rep' },
      h('div', { class: 'card' }, h('h3', {}, 'Last 6 months'), bars, h('div', { class: 'legend' }, h('span', {}, 'Income'), h('span', { class: 'o' }, 'Expense'))),
      h('div', { class: 'card mt' },
        h('h3', {}, 'Spending this month'),
        cats.length ? cats.map(function (k) {
          var pct = total ? byCat[k] / total * 100 : 0;
          return h('div', { class: 'cat' },
            h('div', { class: 'top2' }, h('span', {}, (ICONS[k] || '•') + ' ' + k), h('span', {}, money(byCat[k], S.book) + ' · ' + pct.toFixed(0) + '%')),
            h('div', { class: 'track' }, h('i', { style: 'width:' + pct.toFixed(1) + '%' })));
        }) : h('p', { class: 'empty' }, 'No expenses this month.')),
      h('div', { class: 'card mt' },
        h('h3', {}, 'This month'),
        h('div', { class: 'cat' }, h('div', { class: 'top2' }, h('span', {}, 'Income'), h('span', { class: 'pos' }, money(mi, S.book)))),
        h('div', { class: 'cat' }, h('div', { class: 'top2' }, h('span', {}, 'Expense'), h('span', { class: 'neg' }, money(total, S.book)))),
        h('div', { class: 'cat' }, h('div', { class: 'top2' }, h('span', {}, 'Saved (income - expense)'), h('span', { class: mi - total >= 0 ? 'pos' : 'neg' }, signed(mi - total, S.book)))),
        mc ? h('div', { class: 'cat' }, h('div', { class: 'top2' }, h('span', {}, 'Capital added'), h('span', { class: 'cap' }, money(mc, S.book)))) : null));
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

  function openEntry(x) {
    if (S.offline && !navigator.onLine) { toast('You are offline. Connect to the internet to add or change entries.', true); return; }
    var b = BOOKS[S.book];
    var kind = x ? x.kind : 'expense';
    var amt = h('input', { inputmode: 'decimal', placeholder: '0', value: x ? String(Number(x.amount)) : '', 'aria-label': 'Amount' });
    var cat = h('input', { placeholder: 'Category', maxlength: '60', value: x ? x.category : '' });
    var date = h('input', { type: 'date', value: x ? x.entry_date : today(), max: today() });
    var note = h('textarea', { rows: '2', maxlength: '500', placeholder: 'Note (optional)' }); note.value = x ? x.note : '';
    var err = h('p', { class: 'err' });
    var chips = h('div', { class: 'chips' });
    var kinds = h('div', { class: 'seg' }, Object.keys(KINDS).map(function (k) {
      return h('button', { type: 'button', 'data-kind': k, onclick: function () { kind = k; if (!x) cat.value = ''; paintKind(); } }, KINDS[k]);
    }));
    function paintKind() {
      Array.prototype.forEach.call(kinds.children, function (c) { c.classList.toggle('on', c.dataset.kind === kind); });
      chips.replaceChildren.apply(chips, CATS[kind].map(function (c) {
        return h('button', { type: 'button', class: cat.value === c ? 'on' : '', onclick: function () { cat.value = c; paintKind(); } }, (ICONS[c] || '') + ' ' + c);
      }));
    }
    paintKind();
    var saveBtn = h('button', { class: 'btn primary', type: 'button' }, x ? 'Save changes' : 'Add');
    saveBtn.addEventListener('click', function () {
      var v = parseAmount(amt.value);
      if (!v) { err.textContent = 'Enter an amount.'; amt.focus(); return; }
      if (!date.value) { err.textContent = 'Pick a date.'; return; }
      saveBtn.disabled = true; err.textContent = '';
      save(x, { kind: kind, amount: v, category: cat.value.trim() || (kind === 'capital' ? 'Added fund' : 'Other'), note: note.value.trim(), entry_date: date.value })
        .then(closeSheet)
        .catch(function (e) { err.textContent = e.code === 'signed-out' ? 'Please sign in again.' : 'Could not save. Check your internet and try again.'; })
        .then(function () { saveBtn.disabled = false; });
    });
    var del = x ? h('button', { class: 'btn danger', type: 'button', onclick: function () {
      if (!confirm('Delete this entry? This cannot be undone.')) return;
      rest('money_entries?id=eq.' + Number(x.id), { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
        .then(function () { closeSheet(); toast('Entry deleted.'); load(); })
        .catch(function () { err.textContent = 'Could not delete. Try again.'; });
    } }, 'Delete entry') : null;
    openSheet(h('div', {},
      h('h3', {}, (x ? 'Edit entry' : 'New entry') + ' · ' + b.flag + ' ' + b.sym),
      kinds,
      h('label', { class: 'amount-in' }, h('span', {}, b.sym), amt),
      chips,
      h('div', { class: 'two' }, h('label', { class: 'field' }, h('span', {}, 'Category'), cat), h('label', { class: 'field' }, h('span', {}, 'Date'), date)),
      h('label', { class: 'field' }, h('span', {}, 'Note'), note),
      err,
      h('div', { class: 'actions' }, h('button', { class: 'btn ghost', type: 'button', onclick: closeSheet }, 'Cancel'), saveBtn),
      del));
    if (!x) setTimeout(function () { amt.focus(); }, 300);
  }

  function save(x, row) {
    var body = Object.assign({ book: S.book }, row);
    var req = x
      ? rest('money_entries?id=eq.' + Number(x.id), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(Object.assign(body, { updated_at: new Date().toISOString() })) })
      : rest('money_entries', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(body) });
    return req.then(function () {
      toast(x ? 'Saved.' : (KINDS[row.kind] + ' added: ' + money(row.amount, S.book)));
      var d = new Date(row.entry_date + 'T00:00:00');
      S.month = monthStart(d); paintChrome(); load();
    }).catch(function (e) {
      if (e.code === 'signed-out') showLogin('Please sign in again.');
      throw e;
    });
  }

  /* ---------- menu: export, refresh, sign out ---------- */
  function openMenu() {
    openSheet(h('div', { class: 'menu' },
      h('h3', {}, 'Menu'),
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { closeSheet(); exportCsv(); } }, '⬇ Export ' + BOOKS[S.book].name + ' book (CSV)'),
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { closeSheet(); load(); } }, '↻ Refresh'),
      h('button', { class: 'btn ghost', type: 'button', onclick: function () { closeSheet(); signOut(); } }, 'Sign out'),
      h('button', { class: 'btn', type: 'button', onclick: closeSheet }, 'Close')));
  }

  function exportCsv() {
    var book = S.book, all = [];
    function page(from) {
      return rest('money_entries?book=eq.' + book + '&select=entry_date,kind,category,amount,note&order=entry_date.asc,id.asc', { headers: { Range: from + '-' + (from + 999), 'Range-Unit': 'items' } })
        .then(function (rows) { all = all.concat(rows || []); if (rows && rows.length === 1000) return page(from + 1000); });
    }
    toast('Preparing export…');
    page(0).then(function () {
      var q = function (s) { s = String(s == null ? '' : s); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      var lines = ['Date,Type,Category,Amount (' + BOOKS[book].sym + '),Note'].concat(all.map(function (r) { return [r.entry_date, KINDS[r.kind], r.category, Number(r.amount).toFixed(2), r.note].map(q).join(','); }));
      var blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
      var a = h('a', { href: URL.createObjectURL(blob), download: 'money-' + book + '-' + today() + '.csv' });
      document.body.append(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
      toast('Exported ' + all.length + ' entries.');
    }).catch(function () { toast('Export failed. Check your internet.', true); });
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
