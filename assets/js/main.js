/* main.js — เมนู · สลับ Windows/Mac · ปุ่มคัดลอก · ค้นหาในหน้า · โหมดมืด (ไม่มีตัวติดตาม) */
(function () {
  'use strict';
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };

  /* โหมดมืด/สว่าง */
  var theme = store.get('trg-theme');
  if (theme) root.setAttribute('data-theme', theme);
  var tbtn = document.getElementById('theme-btn');
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'dark';
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function syncTheme() { if (tbtn) { tbtn.setAttribute('aria-pressed', isDark() ? 'true' : 'false'); tbtn.textContent = isDark() ? '☀ สว่าง' : '☾ มืด'; } }
  if (tbtn) {
    tbtn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.setAttribute('data-theme', next); store.set('trg-theme', next); syncTheme();
    });
    syncTheme();
  }

  /* สลับ Windows / Mac / ทั้งสอง */
  var seg = document.getElementById('os-seg');
  function setOS(v) {
    document.body.setAttribute('data-os', v);
    if (!seg) return;
    Array.prototype.forEach.call(seg.querySelectorAll('button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-os') === v ? 'true' : 'false');
    });
  }
  var saved = store.get('trg-os');
  if (!saved) { saved = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? 'mac' : 'win'; }
  setOS(saved);
  if (seg) {
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var v = b.getAttribute('data-os'); store.set('trg-os', v); setOS(v);
    });
  }

  /* เมนูบนมือถือ */
  var mb = document.getElementById('menu-btn'), side = document.getElementById('side');
  if (mb && side) {
    mb.addEventListener('click', function () {
      var o = side.classList.toggle('open'); mb.setAttribute('aria-expanded', o ? 'true' : 'false');
    });
  }

  /* ปุ่มคัดลอก */
  Array.prototype.forEach.call(document.querySelectorAll('.cp'), function (box) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'btn cpb'; b.textContent = 'คัดลอก';
    b.setAttribute('aria-label', 'คัดลอกข้อความตัวอย่าง');
    b.addEventListener('click', function () {
      var c = box.cloneNode(true), x = c.querySelector('.cpb'); if (x) x.remove();
      var t = box.getAttribute('data-copy') || c.textContent;
      var done = function () { b.textContent = 'คัดลอกแล้ว ✓'; setTimeout(function () { b.textContent = 'คัดลอก'; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t.trim()).then(done, done); }
      else {
        var ta = document.createElement('textarea'); ta.value = t.trim(); document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (e) { /* ignore */ } document.body.removeChild(ta); done();
      }
    });
    box.appendChild(b);
  });

  /* ค้นหาในหน้า */
  var fi = document.getElementById('find-in'), fo = document.getElementById('find-out'), mainEl = document.getElementById('main');
  var hits = [], cur = -1;
  function clearMarks() {
    Array.prototype.forEach.call(mainEl.querySelectorAll('mark.hit'), function (m) {
      var p = m.parentNode; p.replaceChild(document.createTextNode(m.textContent), m); p.normalize();
    });
    hits = []; cur = -1;
  }
  function run(q) {
    clearMarks();
    if (!q || q.length < 2) { fo.textContent = ''; return; }
    var walker = document.createTreeWalker(mainEl, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode.nodeName;
        return (p === 'SCRIPT' || p === 'STYLE' || p === 'BUTTON') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    var nodes = [], n; while ((n = walker.nextNode())) nodes.push(n);
    var lq = q.toLowerCase();
    nodes.forEach(function (node) {
      var txt = node.nodeValue, low = txt.toLowerCase(), i = low.indexOf(lq), last = 0, frag = null;
      while (i > -1) {
        if (!frag) frag = document.createDocumentFragment();
        frag.appendChild(document.createTextNode(txt.slice(last, i)));
        var m = document.createElement('mark'); m.className = 'hit'; m.textContent = txt.slice(i, i + q.length);
        frag.appendChild(m); hits.push(m);
        last = i + q.length; i = low.indexOf(lq, last);
      }
      if (frag) { frag.appendChild(document.createTextNode(txt.slice(last))); node.parentNode.replaceChild(frag, node); }
    });
    fo.textContent = hits.length ? '1/' + hits.length : 'ไม่พบ';
    if (hits.length) go(0);
  }
  function go(i) {
    if (!hits.length) return;
    if (cur > -1) hits[cur].classList.remove('cur');
    cur = (i + hits.length) % hits.length;
    hits[cur].classList.add('cur'); hits[cur].scrollIntoView({ block: 'center' });
    fo.textContent = (cur + 1) + '/' + hits.length;
  }
  if (fi && mainEl) {
    var t;
    fi.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { run(fi.value.trim()); }, 200); });
    fi.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); go(cur + (e.shiftKey ? -1 : 1)); }
      if (e.key === 'Escape') { fi.value = ''; run(''); }
    });
  }
})();

/* ห่อ 5: หน้าแรก (ค้นหา/กรองงาน) และหน้างาน (แถบขั้น x/y) */
(function () {
  'use strict';
  var hdr = document.querySelector('header.top');
  function setHH() { if (hdr) document.documentElement.style.setProperty('--hh', hdr.offsetHeight + 'px'); }
  setHH(); window.addEventListener('resize', setHH);

  var q = document.getElementById('task-q');
  if (q) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.tcard'));
    var chips = document.getElementById('chips'), out = document.getElementById('task-n'), none = document.getElementById('task-none');
    var kind = 'all';
    var apply = function () {
      var words = q.value.toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      cards.forEach(function (c) {
        var t = c.getAttribute('data-q'), ok = (kind === 'all' || c.getAttribute('data-k') === kind) && words.every(function (w) { return t.indexOf(w) > -1; });
        c.hidden = !ok; if (ok) n++;
      });
      Array.prototype.forEach.call(document.querySelectorAll('.tcat'), function (s) { s.hidden = !s.querySelector('.tcard:not([hidden])'); });
      out.textContent = (words.length || kind !== 'all') ? 'พบ ' + n + ' งาน' : '';
      none.hidden = n > 0;
    };
    q.addEventListener('input', apply);
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; kind = b.getAttribute('data-k');
      Array.prototype.forEach.call(chips.querySelectorAll('button'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      apply();
    });
  }

  var prog = document.getElementById('tprog');
  if (prog) {
    var steps = Array.prototype.slice.call(document.querySelectorAll('.tstep')), total = steps.length;
    var cur = document.getElementById('tcur'), bar = document.getElementById('tbar');
    var show = function (n) {
      cur.textContent = n; bar.style.width = Math.round(n / total * 100) + '%';
      steps.forEach(function (s, i) { s.classList.toggle('now', i + 1 === n); });
    };
    show(1);
    if ('IntersectionObserver' in window) {
      var vis = {};
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { vis[e.target.getAttribute('data-n')] = e.isIntersecting; });
        var first = 0; for (var i = 1; i <= total; i++) { if (vis[i]) { first = i; break; } }
        if (first) show(first);
      }, { rootMargin: '-25% 0px -55% 0px', threshold: 0 });
      steps.forEach(function (s) { io.observe(s); });
    }
  }
})();
