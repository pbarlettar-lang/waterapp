/* Water App · idioma (español / inglés)
   - Español es el idioma por defecto.
   - Se muestra en inglés si el celular o el navegador está en inglés, o si la persona lo elige con el botón ES / EN.
   - La elección queda guardada (wa_lang) y vale para la página y para la app.
   - El inglés se aplica traduciendo los textos de la pantalla con el diccionario de /i18n-en.js,
     así el código de la app sigue funcionando igual en español. */
(function () {
  var KEY = 'wa_lang';
  function guardado() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function detectar() {
    try { var q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'es') { localStorage.setItem(KEY, q); return q; } } catch (e) {}
    var g = guardado(); if (g === 'en' || g === 'es') return g;
    var l = (navigator.languages && navigator.languages[0]) || navigator.language || 'es';
    return /^en\b/i.test(l) ? 'en' : 'es';
  }
  var LANG = detectar();
  window.WA_LANG = LANG;
  document.documentElement.lang = LANG;

  window.WA_SET_LANG = function (l) { try { localStorage.setItem(KEY, l); } catch (e) {} location.reload(); };
  /* Botón ES / EN: muestra el idioma actual y cambia al otro */
  window.WA_LANG_BTN = function (estilo) {
    return '<button type="button" class="wa-lang" translate="no" onclick="WA_SET_LANG(\'' + (LANG === 'en' ? 'es' : 'en') + '\')" aria-label="' + (LANG === 'en' ? 'Ver en español' : 'View in English') + '" style="' + (estilo || '') + '">'
      + '<span' + (LANG === 'es' ? ' class="on"' : '') + '>ES</span><span' + (LANG === 'en' ? ' class="on"' : '') + '>EN</span></button>';
  };
  var css = document.createElement('style');
  css.textContent = '.wa-lang{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;border:1.5px solid currentColor;background:transparent;color:inherit;font:700 12px/1 Barlow,system-ui,sans-serif;letter-spacing:.04em;cursor:pointer;min-height:32px;flex-shrink:0;white-space:nowrap}'
    + '.wa-lang span{padding:5px 7px;border-radius:999px;opacity:.7}.wa-lang span.on{background:#22b5e3;color:#10303d;opacity:1}';
  (document.head || document.documentElement).appendChild(css);

  /* Para el Capitán: si la persona usa la app en inglés, le pedimos que conteste en inglés */
  window.WA_HINT = function (msgs) {
    if (LANG !== 'en' || !Array.isArray(msgs) || !msgs.length) return msgs;
    var c = msgs.map(function (m) { return Object.assign({}, m); }), u = c[c.length - 1];
    if (u && u.role === 'user') u.content = String(u.content || '') + '\n\n[This member is using Water App in English. Reply in natural, friendly English.]';
    return c;
  };

  window.WA_T = function (s) { return s; };
  if (LANG !== 'en') return;

  /* ---------- traducción al inglés ---------- */
  var RAW = window.WA_EN || {};
  var D = new Map(), DL = new Map(), PAT = [], VALS = new Set(), CACHE = new Map();
  var norm = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };
  var escRe = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  Object.keys(RAW).forEach(function (k) {
    var v = RAW[k], nk = norm(k);
    VALS.add(norm(v));
    if (/\{\d+\}/.test(nk)) {
      var partes = nk.split(/\{(\d+)\}/), re = '^', orden = [], lit = '';
      for (var i = 0; i < partes.length; i++) {
        if (i % 2) { re += '([\\s\\S]*?)'; orden.push(+partes[i]); }
        else { re += escRe(partes[i]); if (partes[i].length > lit.length) lit = partes[i]; }
      }
      PAT.push({ k: nk, re: new RegExp(re + '$'), en: v, orden: orden, lit: lit, n: nk.length });
    } else { D.set(nk, v); DL.set(nk.toLowerCase(), v); }
  });
  PAT.sort(function (a, b) { return b.lit.length - a.lit.length || b.n - a.n; });

  function tr(core, prof) {
    if (!core || prof > 3) return null;
    if (D.has(core)) return D.get(core);
    var fl = /^(.*\S)\s*(→|›|…)$/.exec(core);
    if (fl) { var sin = tr(fl[1], prof + 1); if (sin != null) return sin + ' ' + fl[2]; }
    var low = core.toLowerCase();
    if (DL.has(low)) { var x = DL.get(low); return core === low ? x.toLowerCase() : x; }
    if (VALS.has(core)) return null;
    for (var i = 0; i < PAT.length; i++) {
      var p = PAT[i]; if (p.lit && core.indexOf(p.lit) < 0) continue;
      var m = p.re.exec(core); if (!m) continue;
      /* "{0} en {1}" y otras muy cortas casan con lo que escribe la gente. Solo valen si lo primero es una frase conocida o un número, para no dejar textos a medias. */
      if (/^\{0\}/.test(p.k) && p.lit.trim().length < 5 && !/^[\d\s.,]+$/.test(m[1]) && tr(norm(m[1]), prof + 1) == null) continue;
      return p.en.replace(/\{(\d+)\}/g, function (_, n) {
        var j = p.orden.indexOf(+n), g = j >= 0 ? m[j + 1] : '';
        return T(g, prof + 1);
      });
    }
    if (core.length <= 90) {
      /* "Afiliado fundador N° 12" → frase conocida + número o dato corto. No toca nombres propios. */
      var dato = function (x) { return /^[\d\s#.,:;()+\-–·%/$]*$/.test(x) || /^[A-Z]{2}-[A-Z0-9]+$/.test(x); };
      for (var a = core.length - 1; a > 0; a--) {
        if (core[a] !== ' ') continue;
        var head = core.slice(0, a), resto = core.slice(a + 1);
        if (D.has(head) && (dato(resto) || /[:°·]$/.test(head))) return D.get(head) + ' ' + T(resto, prof + 1);
      }
      for (var b = 0; b < core.length; b++) {
        if (core[b] !== ' ') continue;
        var tail = core.slice(b + 1), ini = core.slice(0, b);
        if (D.has(tail) && (dato(ini) || /^[·:]/.test(tail))) return T(ini, prof + 1) + ' ' + D.get(tail);
      }
    }
    return null;
  }
  function T(s, prof) {
    if (s == null) return s;
    s = String(s);
    if (!/[A-Za-zÁÉÍÓÚáéíóúÑñ]/.test(s)) return s;
    if (CACHE.has(s)) return CACHE.get(s);
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), core = norm(m[2]);
    var r = tr(core, prof || 0);
    var out = r == null ? s : m[1] + r + m[3];
    if (CACHE.size > 5000) CACHE.clear();
    CACHE.set(s, out);
    return out;
  }
  window.WA_T = function (s) { return T(s); };

  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CODE: 1 };
  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  function bloqueado(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP[e.nodeName] || e.isContentEditable) return true;
      if (e.getAttribute && e.getAttribute('translate') === 'no') return true;
    }
    return false;
  }
  function texto(n) {
    var p = n.parentNode; if (!p || bloqueado(p)) return;
    var v = n.data, t = T(v);
    if (t === v) return;
    if (p.nodeName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', norm(v));
    n.data = t;
  }
  function attrs(el) {
    if (bloqueado(el.nodeName === 'TEXTAREA' ? el.parentNode : el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute(a); if (!v) continue;
      var t = T(v); if (t !== v) el.setAttribute(a, t);
    }
    if (el.nodeName === 'INPUT' && /^(button|submit)$/i.test(el.type) && el.value) { var tv = T(el.value); if (tv !== el.value) el.value = tv; }
  }
  function recorrer(root) {
    if (!root) return;
    if (root.nodeType === 3) return texto(root);
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (SKIP[root.nodeName]) return; attrs(root); }
    var w = document.createTreeWalker(root, 5, null), n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) texto(n); else attrs(n); }
  }
  var obs = new MutationObserver(function (lista) {
    for (var i = 0; i < lista.length; i++) {
      var m = lista[i];
      if (m.type === 'childList') for (var j = 0; j < m.addedNodes.length; j++) recorrer(m.addedNodes[j]);
      else if (m.type === 'characterData') texto(m.target);
      else if (m.type === 'attributes' && m.target.nodeType === 1) attrs(m.target);
    }
    if (document.title) { var tt = T(document.title); if (tt !== document.title) document.title = tt; }
  });
  obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value']) });
  document.addEventListener('DOMContentLoaded', function () { recorrer(document.documentElement); });
  if (document.body) recorrer(document.body);

  /* Mensajes del navegador (alert, confirm) */
  ['alert', 'confirm', 'prompt'].forEach(function (f) {
    var o = window[f]; if (!o) return;
    window[f] = function (msg) { var a = Array.prototype.slice.call(arguments); a[0] = T(msg); return o.apply(window, a); };
  });
  /* Textos dibujados en imágenes (certificado e historia) */
  var C2 = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C2) ['fillText', 'strokeText', 'measureText'].forEach(function (f) {
    var o = C2[f]; if (!o) return;
    C2[f] = function (s) { var a = Array.prototype.slice.call(arguments); a[0] = T(s); return o.apply(this, a); };
  });
  /* Fechas en inglés */
  ['toLocaleDateString', 'toLocaleString', 'toLocaleTimeString'].forEach(function (f) {
    var o = Date.prototype[f];
    Date.prototype[f] = function (loc, opt) { if (typeof loc === 'string' && /^es/i.test(loc)) loc = 'en-US'; return o.call(this, loc, opt); };
  });
  /* Compartir: el texto del mensaje también en inglés */
  if (navigator.share) {
    var sh = navigator.share.bind(navigator);
    navigator.share = function (d) { if (d) { d = Object.assign({}, d); if (d.text) d.text = T(d.text); if (d.title) d.title = T(d.title); } return sh(d); };
  }
})();
