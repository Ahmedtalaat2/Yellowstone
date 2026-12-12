/* Yellowstone dashboard (GitHub Pages edition).
 * Content lives in the repo under content/. Saving makes one commit through the GitHub API;
 * the "Publish site" workflow then rebuilds the website (about 2 minutes). */
(function () {
  'use strict'

  // ---------- config ----------
  var here = location.hostname.match(/^([\w-]+)\.github\.io$/)
  var CFG = {
    owner: window.YS_OWNER || (here ? here[1] : 'Ahmedtalaat2'),
    repo: window.YS_REPO || (here ? location.pathname.split('/')[1] : '') || 'Yellowstone',
    branch: 'main',
    api: window.YS_API || 'https://api.github.com',
  }
  CFG.raw = window.YS_RAW || 'https://raw.githubusercontent.com/' + CFG.owner + '/' + CFG.repo + '/' + CFG.branch + '/'
  CFG.site = window.YS_SITE || new URL('../', location.href).href
  var TOKEN_KEY = 'ys-gh-token'
  var store = {
    get: function (k) { try { return localStorage.getItem(k) } catch (e) { return null } },
    set: function (k, v) { try { localStorage.setItem(k, v) } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k) } catch (e) {} },
  }

  // ---------- options (same as the site) ----------
  var O = {
    status: [['offplan', 'على الخارطة'], ['ready', 'جاهز للسكن'], ['rent', 'للإيجار']],
    types: [['apartment', 'شقة'], ['villa', 'فيلا'], ['townhouse', 'تاون هاوس'], ['penthouse', 'بنتهاوس'], ['studio', 'استوديو'], ['commercial', 'تجاري / مكاتب']],
    features: [['post-handover', 'خطة دفع بعد الاستلام'], ['golden-visa', 'مؤهل للإقامة الذهبية'], ['waterfront', 'على البحر'], ['luxury', 'فاخر'], ['furnished', 'مفروش'], ['freehold', 'فري هولد']],
    cats: [['news', 'أخبار السوق'], ['guides', 'دليل المناطق'], ['tips', 'نصايح للمشتري'], ['investment', 'استثمار'], ['launches', 'مشاريع جديدة']],
    purpose: [['sale', 'للبيع'], ['rent', 'للإيجار']],
    completion: [['ready', 'جاهزة'], ['offplan', 'على الخارطة']],
    avail: [['available', 'متاحة'], ['reserved', 'محجوزة'], ['sold', 'تم البيع'], ['rented', 'تم التأجير']],
    emirate: [['dubai', 'دبي'], ['abu-dhabi', 'أبوظبي'], ['sharjah', 'الشارقة'], ['rak', 'رأس الخيمة'], ['ajman', 'عجمان']],
  }
  var label = function (list, v) { for (var i = 0; i < list.length; i++) if (list[i][0] === v) return list[i][1]; return '' }

  // ---------- icons ----------
  var P = {
    home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
    building: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M3 21h18M8 8h3M8 12h3M8 16h3',
    key: 'M15.5 7.5a3.5 3.5 0 1 1-4.9 3.2L4 17.3V20h2.7l.8-.8v-1.7h1.7l1-1v-1.7h1.7l1.8-1.8A3.5 3.5 0 0 1 15.5 7.5zM16.5 9.5h.01',
    news: 'M4 5h13a1 1 0 0 1 1 1v13a2 2 0 0 0 2-2V8M4 5v13a2 2 0 0 0 2 2h12M7 9h7M7 13h7M7 17h4',
    map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
    users: 'M16 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 20v-1a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    plus: 'M12 5v14M5 12h14',
    search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-3.5-3.5',
    edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
    image: 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
    out: 'M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10',
    ext: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
    x: 'M6 6l12 12M18 6 6 18',
    check: 'M5 12.5 10 17 19 7',
    star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 17l-5.2 2.7 1-5.9-4.3-4.1 5.9-.8z',
    whats: 'M4 20l1.3-4A8 8 0 1 1 8 18.8zM9 9.5c0 3 2.5 5.5 5.5 5.5l1.2-1.2-1.8-1-1 .8a4 4 0 0 1-2.5-2.5l.8-1-1-1.8z',
    menu: 'M4 6h16M4 12h16M4 18h16',
    up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6',
    copy: 'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
    next: 'M15 6l-6 6 6 6', prev: 'M9 6l6 6-6 6',
  }
  var ic = function (n, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + P[n] + '"/></svg>' }

  // ---------- helpers ----------
  var $ = function (s, r) { return (r || document).querySelector(s) }
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)) }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] }) }
  var clone = function (o) { return JSON.parse(JSON.stringify(o || {})) }
  var nf = new Intl.NumberFormat('en-US')
  var fmt = function (n) { return n || n === 0 ? nf.format(n) : '' }
  var ar = function (v) { return v && typeof v === 'object' ? (v.ar || v.en || '') : (v || '') }
  var slugify = function (v) {
    return String(v || '').trim().toLowerCase().replace(/[\s_]+/g, '-').replace(/[^\p{L}\p{N}-]+/gu, '').replace(/-+/g, '-').replace(/^-|-$/g, '')
  }
  var AR_LAT = { 'ا': 'a', 'أ': 'a', 'إ': 'i', 'آ': 'a', 'ب': 'b', 'ت': 't', 'ث': 'th', 'ج': 'j', 'ح': 'h', 'خ': 'kh', 'د': 'd', 'ذ': 'th', 'ر': 'r', 'ز': 'z', 'س': 's', 'ش': 'sh', 'ص': 's', 'ض': 'd', 'ط': 't', 'ظ': 'z', 'ع': 'a', 'غ': 'gh', 'ف': 'f', 'ق': 'q', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n', 'ه': 'h', 'ة': 'a', 'و': 'w', 'ي': 'y', 'ى': 'a', 'ء': '', 'ئ': 'e', 'ؤ': 'o', '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' }
  var AR_STOP = ['في', 'من', 'على', 'علي', 'ما', 'قبل', 'بعد', 'إلى', 'الى', 'عن', 'مع', 'هل', 'و', 'أو', 'او', 'يا', 'كل', 'اللي', 'ده', 'دي', 'هذا', 'هذه', 'لك', 'ليك']
  /** short Latin page address (marina-2br style) from any title, Arabic included */
  var latinSlug = function (text) {
    var words = String(text || '').replace(/[ً-ٰٟـ]/g, '').split(/\s+/).filter(function (w) { return w && AR_STOP.indexOf(w) < 0 }).slice(0, 6)
    var out = words.map(function (w) { return w.replace(/^ال(?=..)/, '').split('').map(function (ch) { return AR_LAT[ch] != null ? AR_LAT[ch] : ch }).join('') }).join(' ')
    var sl = slugify(out).replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '')
    if (sl.length > 60) sl = sl.slice(0, 60).replace(/-[^-]*$/, '')
    return sl
  }
  var slugFor = function (typed, title) {
    var src = String(typed || '').trim() || (title && (title.en || title.ar)) || ''
    return /[^\x00-\x7F]/.test(src) ? latinSlug(src) : slugify(src).replace(/[^a-z0-9-]/g, '')
  }
  var b64utf8 = function (s) { var bytes = new TextEncoder().encode(s), bin = ''; for (var i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(bin) }
  var timeAgo = function (iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000
    if (s < 60) return 'من لحظات'
    if (s < 3600) return 'من ' + Math.round(s / 60) + ' دقيقة'
    if (s < 86400) return 'من ' + Math.round(s / 3600) + ' ساعة'
    return new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'long' }).format(new Date(iso))
  }
  function toast(msg, bad) {
    var t = $('#toast'); t.textContent = msg; t.className = 'show' + (bad ? ' bad' : '')
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = '' }, 4200)
  }

  // ---------- rich text (simple writing ↔ the site's format) ----------
  function textNode(t) { return { type: 'text', version: 1, text: t, detail: 0, format: 0, mode: 'normal', style: '' } }
  function lexicalFromText(text, dir) {
    var blocks = String(text || '').replace(/\r/g, '').split(/\n\s*\n/), children = []
    blocks.forEach(function (b) {
      var lines = b.split('\n').filter(function (l) { return l.trim() })
      if (!lines.length) return
      var base = { version: 1, direction: dir, format: '', indent: 0 }
      if (lines.every(function (l) { return /^\s*[-•]\s+/.test(l) })) {
        children.push(Object.assign({ type: 'list', listType: 'bullet', tag: 'ul', start: 1, children: lines.map(function (l, i) { return Object.assign({ type: 'listitem', value: i + 1, children: [textNode(l.replace(/^\s*[-•]\s+/, ''))] }, base) }) }, base))
        return
      }
      if (lines.length === 1 && /^#{2,3}\s+/.test(lines[0])) {
        var lvl = lines[0].match(/^#+/)[0].length
        children.push(Object.assign({ type: 'heading', tag: 'h' + lvl, children: [textNode(lines[0].replace(/^#+\s+/, ''))] }, base))
        return
      }
      var kids = []
      lines.forEach(function (l, i) { if (i) kids.push({ type: 'linebreak', version: 1 }); kids.push(textNode(l)) })
      children.push(Object.assign({ type: 'paragraph', textFormat: 0, textStyle: '', children: kids }, base))
    })
    if (!children.length) return null
    return { root: { type: 'root', version: 1, direction: dir, format: '', indent: 0, children: children } }
  }
  function textFromLexical(doc) {
    if (!doc || !doc.root) return ''
    var plain = function (n) { if (n.type === 'linebreak') return '\n'; if (n.text != null) return n.text; return (n.children || []).map(plain).join('') }
    return doc.root.children.map(function (n) {
      if (n.type === 'heading') return (n.tag === 'h3' ? '### ' : '## ') + plain(n)
      if (n.type === 'list') return n.children.map(function (li) { return '- ' + plain(li) }).join('\n')
      return plain(n)
    }).join('\n\n')
  }

  // ---------- session ----------
  // S = { token, k (data key, base64), uid, name, user, role: 'admin'|'staff', perms: [] } or { token, viaToken: true, role: 'admin' }
  var SESS_KEY = 'ys-session'
  var S = null
  try { S = JSON.parse(store.get(SESS_KEY) || 'null') } catch (e) { S = null }
  if (!S && store.get(TOKEN_KEY)) S = { token: store.get(TOKEN_KEY), viaToken: true, role: 'admin', name: 'المدير' }
  var token = S ? S.token : null
  function saveSession() { store.set(SESS_KEY, JSON.stringify(S)); store.del(TOKEN_KEY) }
  var PERMS = [['projects', 'المشاريع'], ['properties', 'الوحدات'], ['posts', 'المقالات'], ['catalog', 'المناطق والمطوّرين']]
  var isAdmin = function () { return !!S && S.role === 'admin' }
  var can = function (c) {
    if (!S) return false
    if (isAdmin()) return true
    if (c === 'settings' || c === 'home') return c === 'home'
    return (S.perms || []).indexOf(c === 'areas' || c === 'developers' ? 'catalog' : c) >= 0
  }

  // ---------- passwords (the GitHub key is kept encrypted; each account unlocks it with its own password) ----------
  var enc = new TextEncoder(), dec = new TextDecoder(), ITER = 310000
  var toB64 = function (u8) { var s = ''; for (var i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s) }
  var fromB64 = function (b) { var x = atob(b), u = new Uint8Array(x.length); for (var i = 0; i < x.length; i++) u[i] = x.charCodeAt(i); return u }
  var rnd = function (n) { return crypto.getRandomValues(new Uint8Array(n)) }
  function pwKey(pw, salt, iter) {
    return crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (b) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fromB64(salt), iterations: iter || ITER, hash: 'SHA-256' }, b, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    })
  }
  var aesKey = function (raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']) }
  function seal(key, bytes) { var iv = rnd(12); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, bytes).then(function (ct) { return { iv: toB64(iv), ct: toB64(new Uint8Array(ct)) } }) }
  function unseal(key, box) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, key, fromB64(box.ct)).then(function (b) { return new Uint8Array(b) }) }
  function wrapFor(kRaw, pw) { var salt = toB64(rnd(16)); return pwKey(pw, salt, ITER).then(function (k) { return seal(k, kRaw) }).then(function (box) { return { salt: salt, iter: ITER, key: box } }) }
  function unwrap(u, pw) { return pwKey(pw, u.salt, u.iter).then(function (k) { return unseal(k, u.key) }) }
  function sealToken(kRaw, t) { return aesKey(kRaw).then(function (K) { return seal(K, enc.encode(t)) }) }
  var newPassword = function () { var a = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = rnd(12), o = ''; for (var i = 0; i < 12; i++) o += a[r[i] % a.length]; return o }

  // ---------- GitHub ----------
  function gh(path, opts) {
    opts = opts || {}
    var headers = { Accept: opts.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' }
    if (token) headers.Authorization = 'Bearer ' + token
    if (opts.body) headers['Content-Type'] = 'application/json'
    return fetch(CFG.api + path, { method: opts.method || 'GET', headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' }).then(function (r) {
      if (r.status === 401) {
        // the manager may have put in a new GitHub key: pick it up and try once more
        if (S && S.k && !opts.retried) return refreshToken().then(function (ok) {
          if (ok) return gh(path, Object.assign({}, opts, { retried: true }))
          logout(); throw new Error('انتهت صلاحية الدخول، ادخل تاني.')
        })
        logout(); throw new Error('انتهت صلاحية مفتاح الدخول، ادخل تاني.')
      }
      if (!r.ok) return r.text().then(function (t) { var e = new Error(t || r.statusText); e.status = r.status; throw e })
      if (r.status === 204) return null
      return opts.raw ? r.text() : r.json()
    })
  }
  var R = function (p) { return '/repos/' + CFG.owner + '/' + CFG.repo + p }
  /** read the accounts file without a key and unlock the current GitHub key with our data key */
  function refreshToken() {
    return fetch(CFG.api + R('/contents/dashboard-users.json?ref=' + CFG.branch), { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null }).then(function (v) {
        if (!v || !v.token || !S || !S.k || v.token.ct === S.tct) return false
        return aesKey(fromB64(S.k)).then(function (K) { return unseal(K, v.token) }).then(function (tb) { S.token = token = dec.decode(tb); S.tct = v.token.ct; saveSession(); return true })
      }).catch(function () { return false })
  }

  function pool(items, n, fn) {
    var i = 0, out = new Array(items.length)
    function next() { if (i >= items.length) return Promise.resolve(); var k = i++; return fn(items[k]).then(function (v) { out[k] = v; return next() }) }
    var ws = []; for (var w = 0; w < Math.min(n, items.length); w++) ws.push(next())
    return Promise.all(ws).then(function () { return out })
  }

  /** One commit with many file changes: [{path, text} | {path, base64} | {path, remove: true}] */
  function commit(changes, message, retry) {
    var ref, baseTree
    return gh(R('/git/ref/heads/' + CFG.branch)).then(function (r) {
      ref = r.object.sha
      return gh(R('/git/commits/' + ref))
    }).then(function (c) {
      baseTree = c.tree.sha
      return pool(changes, 4, function (ch) {
        if (ch.remove) return Promise.resolve({ path: ch.path, mode: '100644', type: 'blob', sha: null })
        return gh(R('/git/blobs'), { method: 'POST', body: ch.base64 != null ? { content: ch.base64, encoding: 'base64' } : { content: b64utf8(ch.text), encoding: 'base64' } })
          .then(function (b) { return { path: ch.path, mode: '100644', type: 'blob', sha: b.sha } })
      })
    }).then(function (tree) {
      return gh(R('/git/trees'), { method: 'POST', body: { base_tree: baseTree, tree: tree } })
    }).then(function (t) {
      var who = S && S.name && !S.viaToken ? ' — ' + S.name : ''
      return gh(R('/git/commits'), { method: 'POST', body: { message: message + who, tree: t.sha, parents: [ref] } })
    }).then(function (c) {
      return gh(R('/git/refs/heads/' + CFG.branch), { method: 'PATCH', body: { sha: c.sha } }).then(function () { return c.sha })
    }).catch(function (e) {
      if (!retry && e.status === 422) return commit(changes, message, true)
      throw e
    })
  }

  // ---------- accounts file ----------
  var VAULT = 'dashboard-users.json', V = null
  function fetchVault() {
    return gh(R('/contents/' + VAULT + '?ref=' + CFG.branch), { raw: true }).then(function (t) { return JSON.parse(t) }).catch(function (e) { if (e.status === 404) return null; throw e })
  }
  /** read the latest accounts file, change it, save it as one commit */
  function updateVault(fn, msg) {
    return fetchVault().then(function (v) {
      v = v || { v: 1, users: [] }
      return Promise.resolve(fn(v)).then(function () { return commit([{ path: VAULT, text: JSON.stringify(v, null, 2) + '\n' }], msg) }).then(function () {
        V = v
        var me = S && v.users.filter(function (y) { return y.id === S.uid })[0]
        if (me) { S.salt = me.salt; if (v.token) S.tct = v.token.ct; saveSession() }
        return v
      })
    })
  }
  function login(user, pw) {
    return fetchVault().then(function (v) {
      if (!v) { var e = new Error('لسه مفيش حسابات. ادخل بمفتاح جيت هاب مرة واحدة علشان تعمل حساب المدير.'); e.novault = true; throw e }
      var u = v.users.filter(function (x) { return x.user === user.trim().toLowerCase() })[0]
      var bad = new Error('اسم المستخدم أو كلمة السر غلط.')
      if (!u) throw bad
      if (u.active === false) throw new Error('الحساب ده موقوف. كلم المدير.')
      if (!u.key) throw new Error('الحساب ده محتاج كلمة سر جديدة من المدير.')
      return unwrap(u, pw).catch(function () { throw bad }).then(function (kRaw) {
        return aesKey(kRaw).then(function (K) { return unseal(K, v.token) }).then(function (tb) {
          S = { token: dec.decode(tb), k: toB64(kRaw), uid: u.id, name: u.name, user: u.user, role: u.role, perms: u.perms || [], salt: u.salt, tct: v.token.ct }
          token = S.token; V = v; saveSession()
        })
      })
    })
  }

  // ---------- live account check: changes by the manager apply at once ----------
  var SYNC_MS = window.YS_SYNC || 15000
  function kickOut(msg) { closeModal(); dirty = false; logout(); render.err = msg; render() }
  /** re-read the accounts file; returns false when this person can no longer work */
  function syncAccount() {
    if (!S || S.viaToken || !D.loaded) return Promise.resolve(true)
    return fetchVault().then(function (v) {
      if (!S) return false
      var u = v && v.users.filter(function (y) { return y.id === S.uid })[0]
      if (!u) { kickOut('حسابك اتشال من اللوحة. كلم المدير.'); return false }
      if (u.active === false) { kickOut('حسابك اتوقف. كلم المدير.'); return false }
      if (!u.key || u.salt !== S.salt && S.salt) { kickOut(u.key ? 'كلمة السر بتاعتك اتغيّرت. ادخل بالجديدة.' : 'المدير قفل الحساب لحد ما يديك كلمة سر جديدة.'); return false }
      V = v
      var before = JSON.stringify([S.role, (S.perms || []).slice().sort(), S.name])
      S.name = u.name; S.role = u.role; S.perms = u.perms || []; S.salt = u.salt
      var after = JSON.stringify([S.role, S.perms.slice().sort(), S.name])
      var tokChange = v.token && v.token.ct !== S.tct
      var done = tokChange && S.k ? aesKey(fromB64(S.k)).then(function (K) { return unseal(K, v.token) }).then(function (tb) { S.token = token = dec.decode(tb); S.tct = v.token.ct }).catch(function () { kickOut('اتعمل تغيير في الحسابات. ادخل تاني.'); return 'out' }) : Promise.resolve()
      return done.then(function (x) {
        if (x === 'out') return false
        saveSession()
        if (before !== after) {
          var y = window.scrollY
          if (F && $('.editor')) readForm()
          render(); window.scrollTo(0, y)
          toast('صلاحياتك اتحدّثت من المدير')
        }
        return true
      })
    }).catch(function () { return true }) // offline for a moment: try again next time
  }
  setInterval(function () { if (document.visibilityState === 'visible') syncAccount() }, SYNC_MS)
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') syncAccount() })
  window.addEventListener('focus', function () { syncAccount() })

  // ---------- data ----------
  var COLS = {
    projects: { label: 'المشاريع', one: 'مشروع', icon: 'building', title: 'title', page: 'project', drafts: true },
    properties: { label: 'الوحدات', one: 'وحدة', icon: 'key', title: 'title', page: 'property', drafts: true },
    posts: { label: 'المقالات', one: 'مقال', icon: 'news', title: 'title', page: 'post', drafts: true },
    areas: { label: 'المناطق', one: 'منطقة', icon: 'map', title: 'name', page: 'area' },
    developers: { label: 'المطوّرون', one: 'مطوّر', icon: 'users', title: 'name', page: 'developer' },
  }
  var D = { loaded: false, docs: {}, media: [], mediaFiles: [], settings: {}, commits: [] }
  Object.keys(COLS).forEach(function (c) { D.docs[c] = {} })
  var pending = {} // new image file name → { base64, url }

  function loadAll() {
    return gh(R('/git/trees/' + CFG.branch + '?recursive=1')).then(function (tree) {
      var files = tree.tree.filter(function (t) { return t.type === 'blob' && t.path.indexOf('content/') === 0 })
      D.mediaFiles = files.filter(function (f) { return /^content\/media\/[^/]+$/.test(f.path) }).map(function (f) { return f.path.slice(14) })
      var json = files.filter(function (f) { return /\.json$/.test(f.path) })
      return pool(json, 6, function (f) {
        return gh(R('/contents/' + encodeURI(f.path) + '?ref=' + CFG.branch), { raw: true }).then(function (t) { return { path: f.path, data: JSON.parse(t) } })
      })
    }).then(function (all) {
      Object.keys(COLS).forEach(function (c) { D.docs[c] = {} })
      all.forEach(function (f) {
        var m = f.path.match(/^content\/([\w-]+)\/(.+)\.json$/)
        if (m && D.docs[m[1]]) D.docs[m[1]][m[2]] = Object.assign({}, f.data, { slug: m[2] })
        else if (f.path === 'content/media.json') D.media = f.data
        else if (f.path === 'content/settings.json') D.settings = f.data
      })
      D.loaded = true
      loadCommits()
    })
  }
  function loadCommits() {
    return gh(R('/commits?path=content&per_page=6&sha=' + CFG.branch)).then(function (c) { D.commits = c || []; if (route().name === 'home') render() }).catch(function () {})
  }
  var list = function (c) {
    return Object.keys(D.docs[c]).map(function (k) { return D.docs[c][k] }).sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')) })
  }
  var imgUrl = function (file) { return !file ? '' : pending[file] ? pending[file].url : CFG.raw + 'content/media/' + encodeURIComponent(file) }
  var pageUrl = function (c, slug) { return CFG.site + COLS[c].page + '-' + encodeURIComponent(slug) + '.html?v=' + Math.floor(Date.now() / 60000).toString(36) }

  // ---------- publishing status ----------
  var PUB = { state: 'idle', sha: null, since: 0 }
  // Two steps on GitHub: "Publish site" builds the pages, then GitHub Pages puts them online.
  function watchPublish(sha, link) {
    clearTimeout(watchPublish.t); clearInterval(watchPublish.clock)
    PUB = { state: 'build', sha: sha, since: Date.now(), link: link || PUB.link || '' }
    paintPub()
    watchPublish.clock = setInterval(function () { if (PUB.state === 'build' || PUB.state === 'deploy') paintPub(); else clearInterval(watchPublish.clock) }, 1000)
    var tries = 0
    ;(function poll() {
      tries++
      gh(R('/actions/runs?per_page=12')).then(function (r) {
        var runs = r.workflow_runs || []
        var build = runs.filter(function (x) { return x.head_sha === PUB.sha && /^publish site$/i.test(x.name || '') })[0]
        if (build && build.status === 'completed') {
          if (build.conclusion === 'cancelled') {
            // a newer save started its own build, which includes this change too: follow that one
            var newer = runs.filter(function (x) { return /^publish site$/i.test(x.name || '') && x.head_sha !== PUB.sha })[0]
            if (newer) PUB.sha = newer.head_sha
          } else if (build.conclusion !== 'success') { PUB.state = 'fail'; paintPub(); return }
          else {
            if (PUB.state === 'build') { PUB.state = 'deploy'; PUB.built = Date.now(); paintPub() }
            var short = PUB.sha.slice(0, 7)
            var dep = runs.filter(function (x) { return /pages build and deployment/i.test(x.name || '') && String(x.display_title || (x.head_commit && x.head_commit.message) || '').indexOf(short) >= 0 })[0]
            if (dep && dep.status === 'completed') {
              PUB.state = dep.conclusion === 'success' ? 'done' : 'fail'; PUB.doneAt = Date.now(); paintPub(); return
            }
            // GitHub Pages usually finishes within a minute of the build; don't wait forever for its status
            if (Date.now() - PUB.built > 150000) { PUB.state = 'done'; PUB.doneAt = Date.now(); paintPub(); return }
          }
        }
        if (tries < 120) watchPublish.t = setTimeout(poll, 5000)
      }).catch(function () { PUB.state = 'nostatus'; paintPub() })
    })()
  }
  function secs(ms) { var x = Math.max(0, Math.round(ms / 1000)); return x < 60 ? x + ' ثانية' : Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0') + ' دقيقة' }
  function pubHtml() {
    var step = function (on, done, t) { return '<li class="' + (done ? 'done' : on ? 'on' : '') + '">' + (done ? ic('check') : on ? '<span class="spin"></span>' : '<i></i>') + t + '</li>' }
    if (PUB.state === 'build' || PUB.state === 'deploy') {
      var dep = PUB.state === 'deploy'
      return '<div class="pub glass busy"><span class="dot"></span><div><b>جاري النشر على الموقع…</b><small>مرّ ' + secs(Date.now() - PUB.since) + ' · عادةً بياخد حوالي دقيقتين. تقدر تكمّل شغلك عادي.</small>' +
        '<ol class="pub-steps">' + step(false, true, 'اتحفظ') + step(!dep, dep, 'بنجهّز صفحات الموقع') + step(dep, false, 'بنرفعها على الموقع') + '</ol></div></div>'
    }
    var open = PUB.link || CFG.site + '?v=' + (PUB.doneAt || Date.now()).toString(36)
    if (PUB.state === 'done') return '<div class="pub glass"><span class="dot"></span><div><b>اتنشر على الموقع</b><small>خد ' + secs(PUB.doneAt - PUB.since) + '. لو فتحت الصفحة قبل كده ولسه شايف القديم، اعمل تحديث (Refresh).</small></div><a class="btn btn-glass" href="' + esc(open) + '" target="_blank" rel="noopener">' + ic('ext') + (PUB.link ? ' افتح الصفحة' : ' افتح الموقع') + '</a></div>'
    if (PUB.state === 'fail') return '<div class="pub glass fail"><span class="dot"></span><div><b>النشر موقف</b><small>التعديل محفوظ، بس تحديث الموقع ما كملش. جرّب تحفظ تاني، ولو فضلت المشكلة كلمنا.</small></div></div>'
    if (PUB.state === 'nostatus') return '<div class="pub glass busy"><span class="dot"></span><div><b>التعديل اتحفظ</b><small>هيظهر على الموقع خلال دقيقتين تقريباً.</small></div></div>'
    return ''
  }
  function paintPub() { var el = $('#pub'); if (el) el.innerHTML = pubHtml() }

  // ---------- routing ----------
  function route() {
    var h = location.hash.replace(/^#\/?/, '').split('/')
    var name = h[0] || 'home'
    return { name: name, action: h[1] || '', slug: h[2] ? decodeURIComponent(h.slice(2).join('/')) : '' }
  }
  window.addEventListener('hashchange', function () { if (dirty && !confirm('في تعديلات مش محفوظة. تخرج من غير حفظ؟')) { history.forward(); return } dirty = false; render(); window.scrollTo(0, 0) })
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = '' } })
  var dirty = false

  // ---------- shell ----------
  function navLinks() {
    var r = route().name
    var items = [['home', 'الرئيسية', 'home']].concat(['projects', 'properties', 'posts'].filter(can).map(function (c) { return [c, COLS[c].label, COLS[c].icon] }))
    var sec = ['areas', 'developers'].filter(can).map(function (c) { return [c, COLS[c].label, COLS[c].icon] }).concat(can('settings') ? [['settings', 'الإعدادات', 'gear']] : [])
    var a = function (x) { var n = D.docs[x[0]] ? Object.keys(D.docs[x[0]]).length : null; return '<a href="#/' + x[0] + '" class="' + (r === x[0] ? 'on' : '') + '">' + ic(x[2]) + '<span>' + x[1] + '</span>' + (n != null ? '<span class="n">' + n + '</span>' : '') + '</a>' }
    return { main: items.map(a).join(''), sec: sec.map(a).join('') }
  }
  function shell(inner) {
    var n = navLinks(), r = route().name
    var mb = function (k, l, i) { return '<a href="#/' + k + '" class="' + (r === k ? 'on' : '') + '">' + ic(i) + l + '</a>' }
    return '<div class="shell"><aside class="side glass">' +
      '<a class="brand" href="#/home"><b>Y</b><span><strong>YELLOWSTONE</strong><small>لوحة التحكم</small></span></a>' +
      '<nav class="nav" aria-label="الأقسام">' + n.main + '<div class="nav-sep"></div>' + n.sec + '</nav>' +
      '<div class="who"><span class="av">' + esc((S.name || '؟').trim().charAt(0)) + '</span><span><b>' + esc(S.name || '') + '</b><small>' + (isAdmin() ? 'مدير' : 'موظف') + '</small></span></div>' +
      '<div class="side-foot nav"><a href="' + CFG.site + '" target="_blank" rel="noopener">' + ic('ext') + '<span>افتح الموقع</span></a><a href="#" data-logout>' + ic('out') + '<span>خروج</span></a></div>' +
      '</aside><main>' + inner + '</main></div>' +
      '<nav class="mbar glass" aria-label="الأقسام">' + mb('home', 'الرئيسية', 'home') + (can('projects') ? mb('projects', 'المشاريع', 'building') : '') +
      (addItems().length ? '<button class="fab" data-add aria-label="إضافة">' + ic('plus') + '</button>' : '') + (can('posts') ? mb('posts', 'المقالات', 'news') : '') +
      '<button data-more class="' + (['areas', 'developers', 'settings', 'properties'].indexOf(r) >= 0 ? 'on' : '') + '">' + ic('menu') + 'المزيد</button></nav>'
  }
  function addItems() { return [['#/posts/new', 'مقال جديد', 'news', 'posts'], ['#/projects/new', 'مشروع جديد', 'building', 'projects'], ['#/properties/new', 'وحدة جديدة', 'key', 'properties']].filter(function (x) { return can(x[3]) }) }
  function sheet(items) {
    closeSheet()
    var bg = document.createElement('div'); bg.className = 'modal-bg'; bg.style.background = 'rgba(13,20,17,.18)'; bg.dataset.sheet = '1'
    bg.innerHTML = '<div class="sheet glass">' + items.map(function (x) { return '<a href="' + x[0] + '"' + (x[0] === '#logout' ? ' data-logout' : '') + '>' + ic(x[2]) + x[1] + '</a>' }).join('') + '</div>'
    bg.addEventListener('click', function () { closeSheet() })
    document.body.appendChild(bg)
  }
  function closeSheet() { $$('[data-sheet]').forEach(function (x) { x.parentNode.removeChild(x) }) }

  // ---------- views ----------
  function viewHome() {
    var cnt = function (c, pub) { return list(c).filter(function (d) { return !pub || d._status !== 'draft' }).length }
    var mine = ['projects', 'properties', 'posts'].filter(can)
    var drafts = mine.reduce(function (a, c) { return a + list(c).filter(function (d) { return d._status === 'draft' }).length }, 0)
    var hr = new Date().getHours(), hi = hr < 12 ? 'صباح الخير' : 'مساء الخير'
    var recent = mine.reduce(function (a, c) { return a.concat(list(c).slice(0, 4).map(function (d) { return { c: c, d: d } })) }, [])
      .sort(function (a, b) { return String(b.d.createdAt || '').localeCompare(String(a.d.createdAt || '')) }).slice(0, 5)
    var feed = D.commits.length ? '<ul class="feed">' + D.commits.map(function (c) { return '<li><i></i><div>' + esc(c.commit.message.split('\n')[0]) + '<small>' + timeAgo(c.commit.author.date) + '</small></div></li>' }).join('') + '</ul>' : '<p class="sub">لسه مفيش تعديلات.</p>'
    return '<div class="top"><div><p class="kick">' + new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()) + '</p><h1>' + hi + ' 👋</h1><p>كل اللي بتضيفه هنا بيظهر على الموقع تلقائياً.</p></div>' +
      '<div class="acts">' + (can('posts') ? '<a class="btn btn-glass" href="#/posts/new">' + ic('plus') + ' مقال جديد</a>' : '') + (can('projects') ? '<a class="btn btn-dark" href="#/projects/new">' + ic('plus') + ' مشروع جديد</a>' : '') + '</div></div>' +
      '<div id="pub">' + pubHtml() + '</div>' +
      '<section class="kpis">' +
      (can('projects') ? kpi('projects', 'مشاريع منشورة', cnt('projects', true), 'building', false) : '') +
      (can('properties') ? kpi('properties', 'وحدات منشورة', cnt('properties', true), 'key', false) : '') +
      (can('posts') ? kpi('posts', 'مقالات منشورة', cnt('posts', true), 'news', false) : '') +
      '<div class="kpi glass dark">' + ic('edit') + '<span>مسودات</span><b>' + drafts + '</b><small>محفوظة ومش ظاهرة على الموقع</small></div>' +
      '</section>' +
      '<div class="cols"><section class="card glass"><div class="card-head"><h2>أضف بسرعة</h2></div><div class="quick">' +
      (can('posts') ? '<a href="#/posts/new">' + ic('news') + '<span><b>مقال جديد</b><small>خبر أو نصيحة أو دليل</small></span></a>' : '') +
      (can('projects') ? '<a href="#/projects/new">' + ic('building') + '<span><b>مشروع جديد</b><small>مشروع كامل من مطوّر</small></span></a>' : '') +
      (can('properties') ? '<a href="#/properties/new">' + ic('key') + '<span><b>وحدة جديدة</b><small>شقة أو فيلا للبيع أو الإيجار</small></span></a>' : '') +
      (!mine.length ? '<p class="sub" style="margin:0">مفيش أقسام متاحة ليك لسه. كلم المدير يديك صلاحية.</p>' : '') +
      '</div>' +
      '<div class="card-head" style="margin-top:22px"><h2>آخر الإضافات</h2></div>' +
      (recent.length ? '<ul class="rows">' + recent.map(function (x) { return rowHtml(x.c, x.d) }).join('') + '</ul>' : emptyHtml('home', 'لسه مفيش محتوى', 'ابدأ بإضافة أول مشروع أو مقال.')) +
      '</section><section class="card glass"><div class="card-head"><h2>آخر التعديلات</h2></div>' + feed +
      '<div class="card-head" style="margin-top:18px"><h2>طلبات العملاء</h2></div><p class="sub" style="margin:0">طلبات الفورمات بتوصلك على واتساب مباشرة. لما الموقع يتنقل على استضافة، هتظهر هنا كمان مع الإحصائيات.</p></section></div>'
  }
  function kpi(c, l, v, i, dark) { return '<a class="kpi glass' + (dark ? ' dark' : '') + '" href="#/' + c + '">' + ic(i) + '<span>' + l + '</span><b>' + v + '</b><small>عرض الكل ←</small></a>' }
  function emptyHtml(i, t, s, add) { return '<div class="empty">' + ic(i) + '<b>' + t + '</b>' + s + (add ? '<div style="margin-top:14px"><a class="btn btn-dark" href="' + add + '">' + ic('plus') + ' أضف الآن</a></div>' : '') + '</div>' }
  function metaOf(c, d) {
    if (c === 'projects') return [label(O.status, d.status), d.area && D.docs.areas[d.area] ? ar(D.docs.areas[d.area].name) : '', d.startingPrice ? 'من ' + fmt(d.startingPrice) + ' درهم' : ''].filter(Boolean).join(' · ')
    if (c === 'properties') return [label(O.purpose, d.purpose), label(O.types, d.type), d.price ? fmt(d.price) + ' درهم' : '', d.availability && d.availability !== 'available' ? label(O.avail, d.availability) : ''].filter(Boolean).join(' · ')
    if (c === 'posts') return [label(O.cats, d.category), d.publishedAt ? new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d.publishedAt)) : ''].filter(Boolean).join(' · ')
    if (c === 'areas') return label(O.emirate, d.emirate)
    return d.website || ''
  }
  function imageOf(c, d) { return d.heroImage || d.cover || d.image || d.logo || '' }
  function rowHtml(c, d) {
    var t = ar(d[COLS[c].title]) || d.slug, im = imageOf(c, d)
    var pill = COLS[c].drafts ? (d._status === 'draft' ? '<span class="pill">مسودة</span>' : '<span class="pill live">منشور</span>') : ''
    if (d.featured) pill += '<span class="pill star">مميز</span>'
    return '<li class="row">' + (im ? '<img class="thumb" src="' + esc(imgUrl(im)) + '" alt="" loading="lazy">' : '<span class="thumb"></span>') +
      '<a class="row-main" href="#/' + c + '/edit/' + encodeURIComponent(d.slug) + '"><b>' + esc(t) + '</b><small>' + esc(metaOf(c, d) || COLS[c].one) + '</small></a>' + pill +
      '<div class="row-acts"><a class="icon-btn" href="#/' + c + '/edit/' + encodeURIComponent(d.slug) + '" title="تعديل" aria-label="تعديل">' + ic('edit') + '</a>' +
      (d._status !== 'draft' ? '<a class="icon-btn" href="' + pageUrl(c, d.slug) + '" target="_blank" rel="noopener" title="عرض على الموقع" aria-label="عرض على الموقع">' + ic('eye') + '</a>' : '') +
      (c === 'projects' || c === 'properties' ? '<button class="icon-btn" data-dup="' + c + '|' + esc(d.slug) + '" title="اعمل نسخة" aria-label="اعمل نسخة">' + ic('copy') + '</button>' : '') +
      '<button class="icon-btn" data-del="' + c + '|' + esc(d.slug) + '" title="حذف" aria-label="حذف">' + ic('trash') + '</button></div></li>'
  }
  function viewList(c) {
    var M = COLS[c], docs = list(c)
    var q = (viewList.q && viewList.q[c]) || '', f = (viewList.f && viewList.f[c]) || ''
    var shown = docs.filter(function (d) {
      if (f === 'live' && d._status === 'draft') return false
      if (f === 'draft' && d._status !== 'draft') return false
      return !q || JSON.stringify([d[M.title], d.slug]).toLowerCase().indexOf(q.toLowerCase()) >= 0
    })
    return '<div class="top"><div><h1>' + M.label + '</h1><p>' + docs.length + ' ' + M.one + (M.drafts ? ' · ' + docs.filter(function (d) { return d._status === 'draft' }).length + ' مسودة' : '') + '</p></div>' +
      '<div class="acts"><a class="btn btn-dark" href="#/' + c + '/new">' + ic('plus') + ' ' + M.one + ' جديد' + (M.one === 'وحدة' || M.one === 'منطقة' ? 'ة' : '') + '</a></div></div>' +
      '<div id="pub">' + pubHtml() + '</div>' +
      '<section class="card glass"><div class="toolbar"><label class="search field">' + ic('search') + '<input class="in" type="search" placeholder="ابحث بالاسم…" value="' + esc(q) + '" data-q="' + c + '" aria-label="بحث"></label>' +
      (M.drafts ? '<div class="seg" role="group" aria-label="الحالة">' + [['', 'الكل'], ['live', 'منشور'], ['draft', 'مسودة']].map(function (x) { return '<button data-f="' + c + '|' + x[0] + '" class="' + (f === x[0] ? 'on' : '') + '">' + x[1] + '</button>' }).join('') + '</div>' : '') +
      '</div>' +
      (shown.length ? '<ul class="rows">' + shown.map(function (d) { return rowHtml(c, d) }).join('') + '</ul>'
        : docs.length ? emptyHtml('search', 'مفيش نتايج', 'جرّب كلمة تانية.') : emptyHtml(M.icon, 'لسه مفيش ' + M.label, 'أول ما تضيف، هيظهر هنا وعلى الموقع.', '#/' + c + '/new')) +
      '</section>'
  }

  // ---------- form builder ----------
  // field spec: { k: 'title', t: 'text'|'textarea'|'number'|'select'|'chips'|'check'|'image'|'gallery'|'rich'|'rows'|'rel'|'url', l: label, loc: true (has English), req, opts, hint, cols, sub }
  var SPEC = {
    projects: [
      { sec: 'الأساسيات', icon: 'building', fields: [
        { k: 'title', t: 'text', l: 'اسم المشروع', loc: 1, req: 1, ph: 'مثلاً: لاجونا ريزيدنسز' },
        { row: [{ k: 'status', t: 'select', l: 'الحالة', opts: O.status, req: 1, def: 'offplan' }, { k: 'startingPrice', t: 'number', l: 'السعر يبدأ من (درهم)' }] },
        { row: [{ k: 'area', t: 'rel', l: 'المنطقة', rel: 'areas' }, { k: 'developer', t: 'rel', l: 'المطوّر', rel: 'developers' }] },
        { k: 'propertyTypes', t: 'chips', l: 'أنواع الوحدات', opts: O.types },
        { row: [{ k: 'bedroomsMin', t: 'number', l: 'غرف من', hint: '0 = استوديو' }, { k: 'bedroomsMax', t: 'number', l: 'غرف إلى' }, { k: 'handover', t: 'text', l: 'التسليم', loc: 1, ph: 'الربع الثاني 2028' }] },
        { row: [{ k: 'sizeFrom', t: 'number', l: 'المساحة من (قدم²)' }, { k: 'sizeTo', t: 'number', l: 'المساحة إلى (قدم²)' }] },
        { k: 'summary', t: 'textarea', l: 'وصف قصير', loc: 1, hint: 'سطرين بيظهروا في الكارت وفي جوجل' },
      ] },
      { sec: 'الصور', icon: 'image', fields: [{ k: 'heroImage', t: 'image', l: 'الصورة الرئيسية', req: 1 }, { k: 'gallery', t: 'gallery', l: 'معرض الصور', sub: 'image' },
        { k: 'floorPlans', t: 'gallery', l: 'مخططات الوحدات (Floor plans)', sub: 'image', add: 'أضف مخطط', hint: 'صورة لكل مخطط، واكتب تحتها نوعها', caps: [{ k: 'label', l: 'مثلاً: غرفتين نوم', en: 1 }] }] },
      { sec: 'الشرح والمميزات', icon: 'edit', fields: [
        { k: 'description', t: 'rich', l: 'شرح المشروع', loc: 1 },
        { k: 'features', t: 'chips', l: 'مميزات', opts: O.features },
        { k: 'amenities', t: 'rows', l: 'المرافق', sub: [{ k: 'name', t: 'text', l: 'المرفق', loc: 1, req: 1, ph: 'حمام سباحة' }], add: 'أضف مرفق' },
        { k: 'paymentPlan', t: 'rows', l: 'خطة السداد', sub: [{ k: 'label', t: 'text', l: 'المرحلة', loc: 1, req: 1, ph: 'عند الحجز' }, { k: 'percent', t: 'number', l: 'النسبة %', req: 1 }], add: 'أضف مرحلة' },
      ] },
      { sec: 'الموقع والفيديو', icon: 'map', fields: [{ k: 'address', t: 'text', l: 'العنوان', loc: 1, hint: 'بيتعمل منه خريطة جوجل تلقائياً' }, { k: 'videoUrl', t: 'url', l: 'لينك فيديو (يوتيوب)' }] },
    ],
    properties: [
      { sec: 'الأساسيات', icon: 'key', fields: [
        { k: 'title', t: 'text', l: 'اسم الوحدة', loc: 1, req: 1, ph: 'مثلاً: شقة غرفتين بإطلالة على المارينا' },
        { row: [{ k: 'purpose', t: 'select', l: 'بيع أو إيجار', opts: O.purpose, req: 1, def: 'sale' }, { k: 'type', t: 'select', l: 'النوع', opts: O.types, req: 1, def: 'apartment' }, { k: 'completion', t: 'select', l: 'الحالة', opts: O.completion, req: 1, def: 'ready' }] },
        { row: [{ k: 'price', t: 'number', l: 'السعر (درهم)', hint: 'للإيجار: الإيجار السنوي' }, { k: 'size', t: 'number', l: 'المساحة (قدم²)' }] },
        { row: [{ k: 'bedrooms', t: 'number', l: 'غرف النوم', hint: '0 = استوديو' }, { k: 'bathrooms', t: 'number', l: 'الحمامات' }] },
        { row: [{ k: 'area', t: 'rel', l: 'المنطقة', rel: 'areas' }, { k: 'project', t: 'rel', l: 'تابعة لمشروع (اختياري)', rel: 'projects' }] },
        { k: 'summary', t: 'textarea', l: 'وصف قصير', loc: 1 },
      ] },
      { sec: 'الصور', icon: 'image', fields: [{ k: 'heroImage', t: 'image', l: 'الصورة الرئيسية', req: 1 }, { k: 'gallery', t: 'gallery', l: 'صور أكتر', sub: 'image' }] },
      { sec: 'التفاصيل', icon: 'edit', fields: [
        { k: 'description', t: 'rich', l: 'الوصف', loc: 1 },
        { k: 'features', t: 'rows', l: 'المميزات', sub: [{ k: 'name', t: 'text', l: 'الميزة', loc: 1, req: 1, ph: 'بلكونة كبيرة' }], add: 'أضف ميزة' },
        { row: [{ k: 'address', t: 'text', l: 'العنوان', loc: 1 }, { k: 'mapsLink', t: 'url', l: 'لينك Google Maps' }] },
        { k: 'videoUrl', t: 'url', l: 'لينك فيديو (يوتيوب)' },
      ] },
    ],
    posts: [
      { sec: 'المقال', icon: 'news', fields: [
        { k: 'title', t: 'text', l: 'العنوان', loc: 1, req: 1 },
        { k: 'excerpt', t: 'textarea', l: 'مقدمة قصيرة', loc: 1, hint: 'بتظهر في كارت المقال وفي جوجل' },
        { k: 'content', t: 'rich', l: 'المحتوى', loc: 1, big: 1 },
      ] },
      { sec: 'الصورة والقسم', icon: 'image', fields: [{ k: 'cover', t: 'image', l: 'صورة الغلاف' }, { k: 'category', t: 'select', l: 'القسم', opts: O.cats, def: 'news' }] },
    ],
    areas: [
      { sec: 'المنطقة', icon: 'map', fields: [
        { row: [{ k: 'name', t: 'text', l: 'اسم المنطقة', loc: 1, req: 1 }, { k: 'emirate', t: 'select', l: 'الإمارة', opts: O.emirate, def: 'dubai' }] },
        { k: 'image', t: 'image', l: 'صورة' },
        { k: 'description', t: 'rich', l: 'دليل المنطقة', loc: 1 },
        { k: 'features', t: 'rows', l: 'المميزات والخدمات', sub: [{ k: 'name', t: 'text', l: 'الميزة', loc: 1, req: 1, ph: 'مدارس دولية قريبة' }], add: 'أضف ميزة' },
      ] },
    ],
    developers: [
      { sec: 'المطوّر', icon: 'users', fields: [
        { row: [{ k: 'name', t: 'text', l: 'اسم المطوّر', loc: 1, req: 1 }, { k: 'website', t: 'url', l: 'الموقع الرسمي' }] },
        { k: 'logo', t: 'image', l: 'اللوجو' },
        { k: 'description', t: 'rich', l: 'نبذة', loc: 1 },
      ] },
    ],
    settings: [
      { sec: 'بيانات التواصل', icon: 'whats', fields: [
        { row: [{ k: 'phone', t: 'text', l: 'رقم التليفون', ltr: 1 }, { k: 'phone2', t: 'text', l: 'رقم تاني', ltr: 1 }] },
        { row: [{ k: 'whatsapp', t: 'text', l: 'رقم الواتساب', ltr: 1, hint: 'أرقام بس، مثلاً 971561209110. الطلبات بتوصل عليه' }, { k: 'email', t: 'text', l: 'الإيميل', ltr: 1 }] },
        { k: 'address', t: 'text', l: 'العنوان', loc: 1 }, { k: 'hours', t: 'text', l: 'مواعيد العمل', loc: 1 }, { k: 'reraNumber', t: 'text', l: 'رقم RERA / ORN', ltr: 1 },
      ] },
      { sec: 'أول الصفحة الرئيسية', icon: 'home', fields: [
        { row: [{ k: 'heroTitle', t: 'text', l: 'العنوان الكبير', loc: 1 }, { k: 'heroHighlight', t: 'text', l: 'الجزء التاني من العنوان', loc: 1 }] },
        { k: 'heroSubtitle', t: 'textarea', l: 'السطر اللي تحته', loc: 1 }, { k: 'heroImage', t: 'image', l: 'صورة الخلفية' },
      ] },
      { sec: 'صفحة «من نحن»', icon: 'users', fields: [
        { k: 'aboutIntro', t: 'textarea', l: 'مقدمة قصيرة', loc: 1, hint: 'أول سطرين في الصفحة' },
        { k: 'aboutStory', t: 'textarea', l: 'قصتنا', loc: 1, hint: 'سيب سطر فاضي بين الفقرات' },
        { k: 'team', t: 'gallery', l: 'فريق العمل', sub: 'photo', add: 'أضف صور الفريق', hint: 'ارفع صورة لكل شخص واكتب اسمه ومنصبه', caps: [{ k: 'name', l: 'الاسم', en: 1, req: 1 }, { k: 'role', l: 'المنصب', en: 1 }] },
      ] },
      { sec: 'السوشيال ميديا', icon: 'ext', fields: [
        { row: [{ k: 'instagram', t: 'url', l: 'Instagram' }, { k: 'facebook', t: 'url', l: 'Facebook' }] },
        { row: [{ k: 'tiktok', t: 'url', l: 'TikTok' }, { k: 'youtube', t: 'url', l: 'YouTube' }, { k: 'linkedin', t: 'url', l: 'LinkedIn' }] },
      ] },
    ],
  }

  var F = null // current form: { c, slug, isNew, doc }
  var getP = function (o, k, loc) { var v = o[k]; if (loc) return v && typeof v === 'object' ? v[loc] : (loc === 'ar' ? v : '') ; return v }
  function setP(o, k, loc, val) {
    if (loc) { var v = o[k] && typeof o[k] === 'object' && !Array.isArray(o[k]) ? o[k] : {}; if (val === '' || val == null) delete v[loc]; else v[loc] = val; if (Object.keys(v).length) o[k] = v; else delete o[k] }
    else if (val === '' || val == null || (Array.isArray(val) && !val.length && false)) delete o[k]
    else o[k] = val
  }

  function input(f, obj, path, loc) {
    var id = 'f-' + path.replace(/\W/g, '_') + (loc ? '-' + loc : '')
    var v = f.loc ? getP(obj, f.k, loc || 'ar') : obj[f.k]
    var attrs = ' id="' + id + '" data-path="' + esc(path) + '"' + (loc ? ' data-loc="' + loc + '"' : '') + (f.ph && loc !== 'en' ? ' placeholder="' + esc(f.ph) + '"' : '') + (f.ltr || loc === 'en' || f.t === 'url' ? ' class="ltr" dir="ltr"' : '')
    var lab = f.l + (loc === 'en' ? ' (English)' : '')
    var wrap = function (inner) { return '<div class="field' + (f.req && loc !== 'en' ? ' req' : '') + '"><label for="' + id + '">' + esc(lab) + '</label>' + inner + (f.hint && loc !== 'en' ? '<span class="hint">' + esc(f.hint) + '</span>' : '') + '</div>' }
    switch (f.t) {
      case 'text': case 'url': return wrap('<input type="' + (f.t === 'url' ? 'url' : 'text') + '"' + attrs + ' value="' + esc(v) + '">')
      case 'number': return wrap('<input type="number" inputmode="numeric" min="0"' + attrs + ' value="' + esc(v) + '">')
      case 'textarea': return wrap('<textarea' + attrs + '>' + esc(v) + '</textarea>')
      case 'rich': return wrap('<div class="tools" data-for="' + id + '"><button type="button" data-ins="## ">عنوان</button><button type="button" data-ins="- ">نقطة</button></div><textarea' + attrs + ' data-rich="1" class="' + (f.big ? 'big' : '') + (loc === 'en' ? ' ltr' : '') + '">' + esc(textFromLexical(v)) + '</textarea>' + (loc !== 'en' ? '<span class="hint">اكتب عادي. سيب سطر فاضي بين الفقرات، وابدأ السطر بـ ## لعنوان أو - لنقطة.</span>' : ''))
      case 'select': return wrap('<select' + attrs + '>' + (f.req ? '' : '<option value="">—</option>') + f.opts.map(function (o) { return '<option value="' + o[0] + '"' + ((v || f.def) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>' }).join('') + '</select>')
      case 'rel': return wrap('<select' + attrs + '><option value="">—</option>' + list(f.rel).map(function (d) { return '<option value="' + esc(d.slug) + '"' + (v === d.slug ? ' selected' : '') + '>' + esc(ar(d[COLS[f.rel].title]) || d.slug) + '</option>' }).join('') + '</select>')
      case 'chips': return '<div class="field"><span class="lbl">' + esc(f.l) + '</span><div class="chips" data-path="' + esc(path) + '" data-chips="1">' + f.opts.map(function (o) { return '<button type="button" class="chip' + ((v || []).indexOf(o[0]) >= 0 ? ' on' : '') + '" data-v="' + o[0] + '">' + o[1] + '</button>' }).join('') + '</div></div>'
      case 'image': return '<div class="field' + (f.req ? ' req' : '') + '"><label>' + esc(f.l) + '</label>' + imageBox(path, v) + '</div>'
      case 'gallery': {
        var gk = f.sub || 'image', items = v || []
        var pics = items.map(function (g, i) {
          var caps = (f.caps || []).map(function (c) {
            var cp = path + '.' + i + '.' + c.k
            return '<input class="in cap' + (c.req ? ' req-in' : '') + '" data-path="' + esc(cp) + '" data-loc="ar" value="' + esc(getP(g, c.k, 'ar')) + '" placeholder="' + esc(c.l) + '" aria-label="' + esc(c.l) + '">' +
              (c.en ? '<input class="in cap ltr" dir="ltr" data-path="' + esc(cp) + '" data-loc="en" value="' + esc(getP(g, c.k, 'en')) + '" placeholder="English" aria-label="' + esc(c.l) + ' (English)">' : '')
          }).join('')
          return '<div class="pic-item"><div class="pic" draggable="true" data-gi="' + esc(path) + '|' + i + '" title="اسحب الصورة لتغيير ترتيبها"><img src="' + esc(imgUrl(g[gk])) + '" alt="" draggable="false">' +
            '<button type="button" class="x" data-gdel="' + esc(path) + '|' + i + '" aria-label="شيل الصورة">' + ic('x') + '</button>' +
            (items.length > 1 ? '<span class="pic-move"><button type="button" data-gmove="' + esc(path) + '|' + i + '|-1" aria-label="قدّمها"' + (i ? '' : ' disabled') + '>' + ic('prev') + '</button><span>' + (i + 1) + '</span><button type="button" data-gmove="' + esc(path) + '|' + i + '|1" aria-label="أخّرها"' + (i < items.length - 1 ? '' : ' disabled') + '>' + ic('next') + '</button></span>' : '') +
            '</div>' + caps + '</div>'
        }).join('')
        return '<div class="field"><label>' + esc(f.l) + '</label>' + (f.hint ? '<span class="hint" style="margin:-2px 0 4px">' + esc(f.hint) + '</span>' : '') +
          '<div class="pics' + (f.caps ? ' pics-cap' : '') + '" data-gallery="' + esc(path) + '">' + pics +
          '<label class="drop pic" style="aspect-ratio:4/3;display:grid;place-items:center">' + '<span>' + ic('plus') + '<small>' + esc(f.add || 'أضف صور') + '</small></span><input type="file" accept="image/*" multiple data-gadd="' + esc(path) + '" data-gsub="' + gk + '"></label></div>' +
          (items.length > 1 ? '<span class="hint">اسحب الصور أو استخدم الأسهم علشان ترتّبها. أول صورة بتظهر الأول.</span>' : '') + '</div>'
      }
      case 'rows': {
        var cols = []
        f.sub.forEach(function (s) { cols.push({ s: s, loc: s.loc ? 'ar' : '' }); if (s.loc) cols.push({ s: s, loc: 'en' }) })
        var head = '<div class="r r-head">' + cols.map(function (x) { return '<span>' + esc(x.s.l + (x.loc === 'en' ? ' (English)' : '')) + '</span>' }).join('') + '<span class="r-x"></span></div>'
        var body = (v || []).map(function (row, i) {
          return '<div class="r">' + cols.map(function (x) {
            var val = x.s.loc ? getP(row, x.s.k, x.loc) : row[x.s.k], pth = path + '.' + i + '.' + x.s.k
            return '<input class="in' + (x.loc === 'en' ? ' ltr' : '') + '"' + (x.loc === 'en' ? ' dir="ltr"' : '') + ' type="' + (x.s.t === 'number' ? 'number' : 'text') + '" data-path="' + esc(pth) + '"' + (x.loc ? ' data-loc="' + x.loc + '"' : '') + ' value="' + esc(val) + '" placeholder="' + esc(x.loc === 'en' ? 'English' : (x.s.ph || x.s.l)) + '" aria-label="' + esc(x.s.l) + '">'
          }).join('') + '<button type="button" class="icon-btn r-x" data-rdel="' + esc(path) + '|' + i + '" aria-label="مسح">' + ic('trash') + '</button></div>'
        }).join('')
        return '<div class="field"><span class="lbl">' + esc(f.l) + '</span><div class="rowset" style="--cols:' + cols.length + '">' + ((v || []).length ? head + body : '') + '<div><button type="button" class="btn btn-glass" data-radd="' + esc(path) + '">' + ic('plus') + ' ' + esc(f.add || 'أضف') + '</button></div></div></div>'
      }
    }
    return ''
  }
  function imageBox(path, v) {
    return '<div data-img="' + esc(path) + '">' + (v ? '<div class="pic"><img src="' + esc(imgUrl(v)) + '" alt=""><button type="button" class="x" data-idel="' + esc(path) + '" aria-label="شيل الصورة">' + ic('x') + '</button>' + (pending[v] ? '<span class="tag">صورة جديدة</span>' : '') + '</div>'
      : '<div class="drop">' + ic('upload') + '<b>ارفع صورة</b><small>اسحبها هنا أو اضغط للاختيار</small><input type="file" accept="image/*" data-iadd="' + esc(path) + '"></div><div style="margin-top:8px"><button type="button" class="btn btn-ghost" data-ilib="' + esc(path) + '">' + ic('image') + ' اختار من الصور المرفوعة</button></div>') + '</div>'
  }
  function fieldsHtml(fields, doc) {
    var main = '', en = ''
    fields.forEach(function (f) {
      if (f.row) {
        main += '<div class="grid' + (f.row.length === 3 ? '3' : '2') + '">' + f.row.map(function (x) { return input(x, doc, x.k, x.loc ? 'ar' : '') }).join('') + '</div>'
        f.row.forEach(function (x) { if (x.loc) en += input(x, doc, x.k, 'en') })
      } else {
        main += input(f, doc, f.k, f.loc ? 'ar' : '')
        if (f.loc) en += input(f, doc, f.k, 'en')
      }
    })
    return { main: main, en: en }
  }
  function viewEdit(c, slug) {
    var isSettings = c === 'settings'
    var M = COLS[c] || { one: 'الإعدادات', drafts: false }
    if (!F || F.c !== c || F.slug !== slug) {
      var src = isSettings ? D.settings : slug ? D.docs[c][slug] : null
      if (slug && !src && !isSettings) return emptyHtml('search', 'مش لاقيين الصفحة دي', 'يمكن اتمسحت.', '#/' + c)
      F = { c: c, slug: slug, isNew: !slug && !isSettings, doc: clone(src || {}) }
      if (F.isNew) SPEC[c].forEach(function (s) { s.fields.forEach(function (f) { (f.row || [f]).forEach(function (x) { if (x.def && F.doc[x.k] == null) F.doc[x.k] = x.def }) }) })
    }
    var d = F.doc, title = isSettings ? 'الإعدادات' : F.isNew ? (M.one === 'وحدة' ? 'وحدة جديدة' : M.one === 'منطقة' ? 'منطقة جديدة' : M.one + ' جديد') : (ar(d[M.title]) || slug)
    var secs = SPEC[c].map(function (s) {
      var h = fieldsHtml(s.fields, d)
      return '<section class="card glass"><h2 class="sec-title">' + ic(s.icon) + s.sec + '</h2><div class="fields">' + h.main +
        (h.en ? '<details class="en"><summary>' + ic('plus') + ' النسخة الإنجليزية (اختياري)</summary><div class="fields">' + h.en + '</div></details>' : '') + '</div></section>'
    }).join('')
    var live = d._status !== 'draft'
    var aside = '<section class="card glass aside"><h2 class="sec-title">' + ic('check') + 'النشر</h2><div class="fields">' +
      (M.drafts ? '<p class="sub" style="margin:0">' + (F.isNew ? 'لما تدوس نشر، هيظهر على الموقع خلال دقايق.' : live ? 'منشور على الموقع.' : 'مسودة: محفوظة ومش ظاهرة على الموقع.') + '</p>' : '') +
      (c === 'projects' || c === 'properties' || c === 'areas' ? '<label class="switch"><input type="checkbox" data-path="featured"' + (d.featured ? ' checked' : '') + '> ' + (c === 'areas' ? 'تظهر في الرئيسية' : 'مميز (يظهر في الرئيسية)') + '</label>' : '') +
      (c === 'properties' ? input({ k: 'availability', t: 'select', l: 'حالة الوحدة', opts: O.avail, req: 1, def: 'available' }, d, 'availability') + input({ k: 'refNo', t: 'text', l: 'رقم مرجعي (اختياري)', ltr: 1 }, d, 'refNo') : '') +
      (!isSettings ? '<div class="field"><label for="f-slug">رابط الصفحة</label><input id="f-slug" class="ltr" dir="ltr" data-slug="1" value="' + esc(slug || F.typedSlug || '') + '" placeholder="بيتعمل تلقائياً من الاسم"' + (F.isNew ? '' : ' readonly') + '><span class="hint">' + (F.isNew ? 'بيتعمل إنجليزي قصير لوحده من العنوان. تقدر تغيّره.' : 'ثابت عشان اللينكات القديمة تفضل شغالة') + '</span></div>' : '') +
      '<button class="btn btn-dark btn-block" data-save="publish">' + ic('check') + (isSettings ? ' حفظ ونشر' : M.drafts ? (live || F.isNew ? ' نشر' : ' نشر على الموقع') : ' حفظ ونشر') + '</button>' +
      (M.drafts ? '<button class="btn btn-glass btn-block" data-save="draft">حفظ كمسودة</button>' : '') +
      (!isSettings ? '<button class="btn btn-glass btn-block" data-preview>' + ic('eye') + ' معاينة قبل النشر</button>' : '') +
      (!F.isNew && (c === 'projects' || c === 'properties') ? '<button class="btn btn-ghost btn-block" data-dup="' + c + '|' + esc(slug) + '">' + ic('copy') + ' اعمل نسخة</button>' : '') +
      (!F.isNew && !isSettings && live ? '<a class="btn btn-ghost btn-block" href="' + pageUrl(c, slug) + '" target="_blank" rel="noopener">' + ic('eye') + ' عرض على الموقع</a>' : '') +
      (!F.isNew && !isSettings ? '<button class="btn btn-danger btn-block" data-del="' + c + '|' + esc(slug) + '">' + ic('trash') + ' حذف</button>' : '') +
      '</div></section>'
    return '<div class="top"><div><p class="kick">' + (isSettings ? 'للمدير فقط' : '<a class="more" href="#/' + c + '">' + M.label + '</a>') + '</p><h1>' + esc(title) + '</h1></div></div>' + (isSettings ? settingsTabs('site') : '') +
      '<div id="pub">' + pubHtml() + '</div>' +
      '<div class="editor"><div class="stack">' + secs + '</div>' + aside + '</div>'
  }

  // read the form back into F.doc
  function readForm() {
    var d = F.doc
    $$('#app [data-path]').forEach(function (el) {
      var path = el.dataset.path, loc = el.dataset.loc || ''
      if (el.dataset.chips) return
      var parts = path.split('.'), o = d
      for (var i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null) o[parts[i]] = /^\d+$/.test(parts[i + 1]) ? [] : {}; o = o[parts[i]] }
      var k = parts[parts.length - 1], v
      if (el.type === 'checkbox') v = el.checked || undefined
      else if (el.type === 'number') v = el.value === '' ? undefined : Number(el.value)
      else if (el.dataset.rich) v = el.value.trim() ? lexicalFromText(el.value, loc === 'en' ? 'ltr' : 'rtl') : undefined
      else v = el.value.trim() === '' ? undefined : el.value.trim()
      setP(o, k, loc, v)
    })
  }

  // remove list rows left completely empty, so a blank row never blocks publishing
  function isBlank(v) { return v == null || v === '' || (Array.isArray(v) ? v.every(isBlank) : typeof v === 'object' ? Object.keys(v).every(function (k) { return isBlank(v[k]) }) : false) }
  function prune(v) {
    if (Array.isArray(v)) return v.filter(function (x) { return !(x && typeof x === 'object' && !Array.isArray(x) && isBlank(x)) }).map(prune)
    if (v && typeof v === 'object') { Object.keys(v).forEach(function (k) { v[k] = prune(v[k]) }); return v }
    return v
  }

  function validate() {
    var bad = null
    $$('#app .field.req').forEach(function (fd) {
      fd.classList.toggle('err', false)
      var el = $('[data-path]', fd)
      var img = $('[data-img]', fd)
      var empty = img ? !$('img', img) : el && !String(el.value || '').trim()
      if (empty) { fd.classList.toggle('err', true); bad = bad || fd }
    })
    $$('#app .req-in').forEach(function (el) { var empty = !el.value.trim(); el.classList.toggle('err', empty); if (empty && !bad) bad = el })
    if (bad) { bad.scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('في خانات مطلوبة لسه فاضية', true) }
    return !bad
  }

  function save(mode) {
    if (!can(F.c)) { toast('مش مسموح لك تعدّل هنا.', true); return }
    readForm()
    if (!validate()) return
    F.doc = prune(F.doc)
    var c = F.c, d = F.doc, isSettings = c === 'settings'
    var changes = [], newFiles = []
    var collect = function (v) {
      if (typeof v === 'string' && pending[v] && newFiles.indexOf(v) < 0) newFiles.push(v)
      else if (Array.isArray(v)) v.forEach(collect)
      else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { collect(v[k]) })
    }
    collect(d)
    var path, msg, slug = F.slug
    if (isSettings) {
      path = 'content/settings.json'; msg = 'تعديل إعدادات الموقع'
      changes.push({ path: path, text: JSON.stringify(d, null, 2) + '\n' })
    } else {
      var M = COLS[c]
      if (F.isNew) {
        var want = slugFor($('[data-slug]').value, d[M.title])
        if (!want) { toast('اكتب الاسم الأول', true); return }
        slug = want; var n = 2
        while (D.docs[c][slug]) slug = want + '-' + n++
        d.createdAt = new Date().toISOString()
      }
      if (M.drafts) d._status = mode === 'draft' ? 'draft' : 'published'
      if (c === 'posts' && d._status === 'published' && !d.publishedAt) d.publishedAt = new Date().toISOString()
      if (c === 'projects') {
        var addr = d.address && (d.address.en || d.address.ar)
        if (addr && (!d.mapEmbedUrl || d._autoMap)) { d.mapEmbedUrl = 'https://www.google.com/maps?q=' + encodeURIComponent(addr) + '&output=embed'; d._autoMap = true }
      }
      var out = clone(d); delete out.slug
      path = 'content/' + c + '/' + slug + '.json'
      changes.push({ path: path, text: JSON.stringify(out, null, 2) + '\n' })
      var t = ar(d[M.title])
      msg = (F.isNew ? 'إضافة ' : mode === 'draft' ? 'حفظ مسودة ' : 'تعديل ') + M.one + ': ' + t
    }
    if (newFiles.length) {
      var media = clone(D.media)
      newFiles.forEach(function (f) {
        changes.push({ path: 'content/media/' + f, base64: pending[f].base64 })
        media.push({ file: f, alt: ar(d.title || d.name) || '' })
      })
      changes.push({ path: 'content/media.json', text: JSON.stringify(media, null, 2) + '\n' })
    }
    busy(true)
    syncAccount().then(function (ok) {
      if (!ok) throw { quiet: true }
      if (!can(c)) throw new Error('صلاحيتك على القسم ده اتشالت')
      return commit(changes, msg)
    }).then(function (sha) {
      if (isSettings) D.settings = clone(d)
      else D.docs[c][slug] = Object.assign(clone(d), { slug: slug })
      newFiles.forEach(function (f) { D.media.push({ file: f, alt: ar(d.title || d.name) || '' }); if (D.mediaFiles.indexOf(f) < 0) D.mediaFiles.push(f); delete pending[f] })
      dirty = false
      F = null
      watchPublish(sha, !isSettings && d._status !== 'draft' ? pageUrl(c, slug) : '')
      toast(mode === 'draft' ? 'اتحفظت كمسودة' : 'اتحفظ، وبيتنشر على الموقع دلوقتي')
      location.hash = isSettings ? '#/settings' : '#/' + c + '/edit/' + encodeURIComponent(slug)
      render()
      setTimeout(loadCommits, 2500)
    }).catch(function (e) { if (!e.quiet) toast('الحفظ ما نجحش: ' + shortErr(e), true) }).then(function () { busy(false) })
  }
  function shortErr(e) { var m = String(e && e.message || e); try { m = JSON.parse(m).message || m } catch (x) {} return m.slice(0, 140) }
  function busy(on) { $$('[data-save]').forEach(function (b) { b.disabled = on; if (on) { b.dataset.t = b.innerHTML; b.innerHTML = '<span class="spin" style="width:16px;height:16px;border-color:rgba(255,255,255,.3);border-top-color:#fff"></span> جاري الحفظ…' } else if (b.dataset.t) b.innerHTML = b.dataset.t }) }

  function remove(c, slug) {
    if (!can(c)) { toast('مش مسموح لك تحذف هنا.', true); return }
    var d = D.docs[c][slug], M = COLS[c]
    modal('<h3>حذف ' + M.one + '؟</h3><p>«' + esc(ar(d[M.title]) || slug) + '» هيتشال من الموقع. الصور هتفضل محفوظة.</p><div class="acts"><button class="btn btn-dark" style="background:var(--bad)" data-ok>' + ic('trash') + ' احذف</button><button class="btn btn-glass" data-close>إلغاء</button></div>', function (box) {
      $('[data-ok]', box).addEventListener('click', function () {
        this.disabled = true; this.innerHTML = '<span class="spin"></span>'
        syncAccount().then(function (ok) {
          if (!ok) throw { quiet: true }
          if (!can(c)) throw new Error('صلاحيتك على القسم ده اتشالت')
          return commit([{ path: 'content/' + c + '/' + slug + '.json', remove: true }], 'حذف ' + M.one + ': ' + (ar(d[M.title]) || slug))
        }).then(function (sha) {
          delete D.docs[c][slug]; closeModal(); F = null; watchPublish(sha); toast('اتحذف، وبيتشال من الموقع دلوقتي')
          if (route().action === 'edit') location.hash = '#/' + c; else render()
          setTimeout(loadCommits, 2500)
        }).catch(function (e) { closeModal(); if (!e.quiet) toast('الحذف ما نجحش: ' + shortErr(e), true) })
      })
    })
  }
  function duplicate(c, slug) {
    var src = D.docs[c][slug]; if (!src || !can(c)) return
    var d = clone(src); delete d.slug; delete d.createdAt; delete d.publishedAt; delete d.featured; delete d.refNo
    d._status = 'draft'
    var tk = COLS[c].title
    if (d[tk] && typeof d[tk] === 'object') { if (d[tk].ar) d[tk].ar += ' (نسخة)'; if (d[tk].en) d[tk].en += ' (copy)' }
    F = { c: c, slug: '', isNew: true, doc: d }
    dirty = false
    if (location.hash === '#/' + c + '/new') render(); else location.hash = '#/' + c + '/new'
    setTimeout(function () { dirty = true; toast('دي نسخة. غيّر الاسم واللي محتاجه، وبعدين انشر.') }, 50)
  }
  function lexHtml(doc) {
    if (!doc || !doc.root) return ''
    var inl = function (n) { if (n.type === 'linebreak') return '<br>'; if (n.text != null) return esc(n.text); return (n.children || []).map(inl).join('') }
    return doc.root.children.map(function (n) {
      if (n.type === 'heading') return '<' + (n.tag === 'h3' ? 'h4' : 'h3') + '>' + inl(n) + '</' + (n.tag === 'h3' ? 'h4' : 'h3') + '>'
      if (n.type === 'list') return '<ul>' + n.children.map(function (li) { return '<li>' + inl(li) + '</li>' }).join('') + '</ul>'
      return '<p>' + inl(n) + '</p>'
    }).join('')
  }
  function preview() {
    readForm()
    var c = F.c, d = F.doc, M = COLS[c], im = imageOf(c, d)
    var title = ar(d[M.title]) || 'من غير عنوان'
    var price = c === 'projects' ? (d.startingPrice ? 'يبدأ من ' + fmt(d.startingPrice) + ' درهم' : 'السعر عند الطلب') : c === 'properties' ? (d.price ? fmt(d.price) + ' درهم' + (d.purpose === 'rent' ? ' / سنوياً' : '') : 'السعر عند الطلب') : ''
    var body = d.description || d.content
    var gal = (d.gallery || []).map(function (g) { return g.image }).filter(Boolean)
    var chips = c === 'projects' ? (d.propertyTypes || []).map(function (x) { return label(O.types, x) }).concat((d.features || []).map(function (x) { return label(O.features, x) })) : (d.features || d.amenities || []).map(function (x) { return typeof x === 'object' ? ar(x.name) : x })
    var plan = d.paymentPlan || []
    var html = '<div class="pv">' +
      (im ? '<img class="pv-hero" src="' + esc(imgUrl(im)) + '" alt="">' : '<div class="pv-hero pv-noimg">' + ic('image') + '<small>مفيش صورة</small></div>') +
      '<div class="pv-in"><p class="pv-meta">' + esc(metaOf(c, d) || M.one) + '</p><h2>' + esc(title) + '</h2>' +
      (price ? '<p class="pv-price">' + esc(price) + '</p>' : '') +
      (ar(d.summary || d.excerpt) ? '<p class="pv-lead">' + esc(ar(d.summary || d.excerpt)) + '</p>' : '') +
      (chips.filter(Boolean).length ? '<div class="pv-chips">' + chips.filter(Boolean).map(function (x) { return '<span>' + esc(x) + '</span>' }).join('') + '</div>' : '') +
      (body && body.ar ? '<div class="pv-body">' + lexHtml(body.ar) + '</div>' : '') +
      (gal.length ? '<h3>الصور</h3><div class="pv-gal">' + gal.map(function (g) { return '<img src="' + esc(imgUrl(g)) + '" alt="">' }).join('') + '</div>' : '') +
      ((d.floorPlans || []).length ? '<h3>مخططات الوحدات</h3><div class="pv-gal">' + d.floorPlans.map(function (g) { return '<figure><img src="' + esc(imgUrl(g.image)) + '" alt="">' + (ar(g.label) ? '<figcaption>' + esc(ar(g.label)) + '</figcaption>' : '') + '</figure>' }).join('') + '</div>' : '') +
      (plan.length ? '<h3>خطة السداد</h3><div class="pv-plan">' + plan.map(function (st) { return '<div><b>' + esc(st.percent) + '%</b>' + esc(ar(st.label)) + '</div>' }).join('') + '</div>' : '') +
      '</div></div>'
    modal('<div class="pv-top"><div><h3>معاينة: ' + esc(title) + '</h3><p>شكل تقريبي للصفحة قبل النشر. الشكل النهائي بيبقى بتصميم الموقع.</p></div><button class="icon-btn" data-close aria-label="قفل">' + ic('x') + '</button></div>' + html, function (b) { $('.modal', b).classList.add('modal-wide') })
  }
  function modal(html, after) {
    closeModal()
    var bg = document.createElement('div'); bg.className = 'modal-bg'; bg.dataset.modal = '1'
    bg.innerHTML = '<div class="modal glass" role="dialog" aria-modal="true">' + html + '</div>'
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-close]')) closeModal() })
    document.body.appendChild(bg); if (after) after(bg)
  }
  function closeModal() { $$('[data-modal]').forEach(function (x) { x.parentNode.removeChild(x) }) }

  // images: shrink big photos before upload
  function readImage(file) {
    return new Promise(function (res, rej) {
      if (!/^image\//.test(file.type)) return rej(new Error('الملف لازم يكون صورة'))
      var base = slugify(file.name.replace(/\.[^.]+$/, '')).replace(/[^a-z0-9-]/g, '') || 'image'
      var name = base.slice(0, 40) + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) + '.jpg'
      var url = URL.createObjectURL(file), img = new Image()
      img.onload = function () {
        var max = 2000, w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, max / Math.max(w, h))
        var cv = document.createElement('canvas'); cv.width = Math.round(w * s); cv.height = Math.round(h * s)
        var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.drawImage(img, 0, 0, cv.width, cv.height)
        var data = cv.toDataURL('image/jpeg', 0.86)
        pending[name] = { base64: data.split(',')[1], url: data }
        URL.revokeObjectURL(url); res(name)
      }
      img.onerror = function () { rej(new Error('مش قادرين نقرا الصورة')) }
      img.src = url
    })
  }
  function setAt(path, v) {
    var parts = path.split('.'), o = F.doc
    for (var i = 0; i < parts.length - 1; i++) { if (o[parts[i]] == null) o[parts[i]] = {}; o = o[parts[i]] }
    if (v == null) delete o[parts[parts.length - 1]]; else o[parts[parts.length - 1]] = v
  }
  function moveItem(path, from, to) {
    readForm(); var arr = getAt(path) || []
    if (to < 0 || to >= arr.length || from === to) return
    var it = arr.splice(from, 1)[0]; arr.splice(to, 0, it); setAt(path, arr); redraw()
  }
  function getAt(path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k] }, F.doc) }
  function rerender() { var y = window.scrollY; readForm(); render(); window.scrollTo(0, y); dirty = true }
  // redraw after a list changed shape (moved or removed items): the form was already read, so don't read the old screen again
  function redraw() { var y = window.scrollY; render(); window.scrollTo(0, y); dirty = true }

  function viewLogin(err, mode) {
    var head = '<div class="brand"><b>Y</b><span><strong>YELLOWSTONE</strong><small>REAL ESTATE</small></span></div><h1>لوحة التحكم</h1>'
    if (mode !== 'token') {
      return '<div class="login"><form class="glass" data-login="pw">' + head + '<p class="lead">ادخل باسم المستخدم وكلمة السر.</p>' +
        (err ? '<div class="err-box">' + esc(err) + '</div>' : '') +
        '<div class="fields"><div class="field"><label for="lu">اسم المستخدم</label><input id="lu" class="ltr" dir="ltr" autocomplete="username" autocapitalize="none" required></div>' +
        '<div class="field"><label for="lp">كلمة السر</label><input id="lp" class="ltr" dir="ltr" type="password" autocomplete="current-password" required></div></div>' +
        '<button class="btn btn-dark btn-block" style="margin-top:16px" type="submit">دخول</button>' +
        '<p class="note">نسيت كلمة السر؟ المدير يقدر يعملك واحدة جديدة.<br><button type="button" class="linkbtn" data-mode="token">دخول المدير بمفتاح جيت هاب (أول مرة أو للطوارئ)</button></p></form></div>'
    }
    var tokenUrl = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('Yellowstone dashboard') + '&description=' + encodeURIComponent('Dashboard for the Yellowstone website') + '&target_name=' + encodeURIComponent(CFG.owner) + '&expires_in=365&contents=write&actions=read'
    return '<div class="login"><form class="glass" data-login="token">' + head + '<p class="lead">للمدير بس: أول مرة، أو لو نسيت كلمة السر.</p>' +
      (err ? '<div class="err-box">' + esc(err) + '</div>' : '') +
      '<ol class="steps"><li><span>اعمل مفتاح دخول من جيت هاب: <a href="' + tokenUrl + '" target="_blank" rel="noopener"><b>اضغط هنا</b></a></span></li>' +
      '<li><span>في «Repository access» اختار الريبو <b dir="ltr">' + esc(CFG.repo) + '</b>، وفي الصلاحيات خلّي <b dir="ltr">Contents</b> = Read and write و <b dir="ltr">Actions</b> = Read.</span></li>' +
      '<li><span>انسخ المفتاح والصقه هنا. بعدها هتعمل اسم مستخدم وكلمة سر وتدخل بيهم على طول.</span></li></ol>' +
      '<div class="field"><label for="tk">مفتاح الدخول</label><input id="tk" class="ltr" dir="ltr" type="password" autocomplete="off" placeholder="github_pat_…" required></div>' +
      '<button class="btn btn-dark btn-block" style="margin-top:14px" type="submit">دخول</button>' +
      '<p class="note"><button type="button" class="linkbtn" data-mode="pw">رجوع للدخول بكلمة السر</button></p></form></div>'
  }
  function viewSetup(err, reset) {
    return '<div class="login"><form class="glass" data-setup>' +
      '<div class="brand"><b>Y</b><span><strong>YELLOWSTONE</strong><small>REAL ESTATE</small></span></div>' +
      '<h1>' + (reset ? 'حساب مدير جديد' : 'اعمل حساب المدير') + '</h1><p class="lead">' + (reset ? 'الحسابات التانية هتفضل موجودة بس محتاجة كلمات سر جديدة منك.' : 'خطوة أخيرة: من هنا ورايح هتدخل باسم مستخدم وكلمة سر، والمفتاح هيتحفظ متشفّر.') + '</p>' +
      (err ? '<div class="err-box">' + esc(err) + '</div>' : '') +
      '<div class="fields"><div class="field"><label for="sn">اسمك</label><input id="sn" required value="' + esc(S && S.name !== 'المدير' ? S.name : '') + '" placeholder="مثلاً: أحمد"></div>' +
      '<div class="field"><label for="su">اسم المستخدم</label><input id="su" class="ltr" dir="ltr" autocapitalize="none" required placeholder="ahmed"><span class="hint">حروف إنجليزي صغيرة وأرقام</span></div>' +
      '<div class="field"><label for="sp">كلمة السر</label><input id="sp" class="ltr" dir="ltr" type="password" autocomplete="new-password" required><span class="hint">8 حروف على الأقل. خليها قوية: حروف وأرقام.</span></div>' +
      '<div class="field"><label for="sp2">اكتب كلمة السر تاني</label><input id="sp2" class="ltr" dir="ltr" type="password" autocomplete="new-password" required></div></div>' +
      '<button class="btn btn-dark btn-block" style="margin-top:16px" type="submit" data-setupbtn>حفظ ودخول</button>' +
      (reset ? '<p class="note"><a class="linkbtn" href="#/home" data-cancelreset>إلغاء</a></p>' : '') + '</form></div>'
  }
  function checkPw(pw, pw2) {
    if (pw.length < 8) return 'كلمة السر لازم تبقى 8 حروف على الأقل.'
    if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'خلي كلمة السر فيها حروف وأرقام.'
    if (pw2 != null && pw !== pw2) return 'كلمتين السر مش زي بعض.'
    return ''
  }
  var USER_RE = /^[a-z0-9._-]{3,30}$/
  function setupAdmin(name, user, pw, reset) {
    var kRaw = rnd(32), id = 'u' + Date.now().toString(36)
    return Promise.all([sealToken(kRaw, token), wrapFor(kRaw, pw)]).then(function (x) {
      return updateVault(function (v) {
        v.token = x[0]
        v.users = (v.users || []).filter(function (u) { return u.user !== user }).map(function (u) { delete u.key; delete u.salt; return u })
        v.users.unshift(Object.assign({ id: id, name: name, user: user, role: 'admin', perms: [], active: true, created: new Date().toISOString() }, x[1]))
      }, reset ? 'الحسابات: حساب مدير جديد' : 'الحسابات: إنشاء حساب المدير').then(function () {
        S = { token: token, k: toB64(kRaw), uid: id, name: name, user: user, role: 'admin', perms: [], salt: x[1].salt, tct: x[0].ct }; saveSession()
      })
    })
  }

  // ---------- team (manager only) ----------
  function settingsTabs(on) {
    return '<div class="seg tabs" role="tablist"><a href="#/settings" class="' + (on === 'site' ? 'on' : '') + '">' + ic('gear') + ' بيانات الموقع</a><a href="#/settings/team" class="' + (on === 'team' ? 'on' : '') + '">' + ic('users') + ' الحسابات والموظفين</a></div>'
  }
  function permText(u) { return u.role === 'admin' ? 'كل الصلاحيات + الإعدادات' : (u.perms || []).length ? PERMS.filter(function (p) { return u.perms.indexOf(p[0]) >= 0 }).map(function (p) { return p[1] }).join('، ') : 'من غير صلاحيات' }
  function viewTeam() {
    var top = '<div class="top"><div><p class="kick">للمدير فقط</p><h1>الإعدادات</h1></div></div>' + settingsTabs('team')
    if (S.viaToken) {
      return top + '<section class="card glass"><h2 class="sec-title">' + ic('key') + 'انت داخل بمفتاح جيت هاب</h2><p class="sub">علشان تدير الموظفين ادخل باسم المستخدم وكلمة السر بتوعك. لو نسيت كلمة السر، اعمل حساب مدير جديد من هنا.</p>' +
        '<div class="acts" style="justify-content:flex-start"><button class="btn btn-dark" data-reset>' + ic('plus') + ' حساب مدير جديد</button></div></section>'
    }
    var users = (V && V.users) || []
    var rows = users.map(function (u) {
      var me = u.id === S.uid
      var pills = '<span class="pill' + (u.role === 'admin' ? ' star' : '') + '">' + (u.role === 'admin' ? 'مدير' : 'موظف') + '</span>' +
        (u.active === false ? '<span class="pill">موقوف</span>' : !u.key ? '<span class="pill warn">محتاج كلمة سر</span>' : '')
      return '<li class="row"><span class="av">' + esc((u.name || '؟').trim().charAt(0)) + '</span><div class="row-main"><b>' + esc(u.name) + (me ? ' (انت)' : '') + '</b><small><span dir="ltr">@' + esc(u.user) + '</span> · ' + esc(permText(u)) + '</small></div>' + pills +
        '<div class="row-acts"><button class="icon-btn" data-uedit="' + esc(u.id) + '" title="تعديل" aria-label="تعديل">' + ic('edit') + '</button>' +
        (me ? '' : '<button class="icon-btn" data-udel="' + esc(u.id) + '" title="حذف" aria-label="حذف">' + ic('trash') + '</button>') + '</div></li>'
    }).join('')
    return top +
      '<section class="card glass"><div class="card-head"><h2>الموظفين</h2><button class="btn btn-dark" data-uadd>' + ic('plus') + ' إضافة موظف</button></div>' +
      '<p class="sub" style="margin-top:-6px">كل موظف بيدخل باسم مستخدم وكلمة سر، ويشوف بس الأقسام اللي اخترتها له. الإعدادات بتظهر للمدير بس.</p>' +
      '<ul class="rows">' + rows + '</ul></section>' +
      '<div class="cols"><section class="card glass"><h2 class="sec-title">' + ic('key') + 'كلمة السر بتاعتي</h2><form class="fields" data-mypw>' +
      '<div class="field"><label for="mp0">كلمة السر الحالية</label><input id="mp0" class="ltr" dir="ltr" type="password" autocomplete="current-password" required></div>' +
      '<div class="field"><label for="mp1">كلمة السر الجديدة</label><input id="mp1" class="ltr" dir="ltr" type="password" autocomplete="new-password" required><span class="hint">8 حروف على الأقل، حروف وأرقام.</span></div>' +
      '<div class="field"><label for="mp2">اكتبها تاني</label><input id="mp2" class="ltr" dir="ltr" type="password" autocomplete="new-password" required></div>' +
      '<div><button class="btn btn-dark" type="submit">' + ic('check') + ' غيّر كلمة السر</button></div></form></section>' +
      '<section class="card glass"><h2 class="sec-title">' + ic('gear') + 'مفتاح جيت هاب</h2><p class="sub">ده المفتاح اللي اللوحة بتنشر بيه على الموقع، ومحفوظ متشفّر. غيّره لو انتهت صلاحيته، أو بعد ما تحذف موظف علشان تقفل عليه أي دخول قديم.</p>' +
      '<div class="acts" style="justify-content:flex-start"><button class="btn btn-glass" data-tok>' + ic('key') + ' تغيير المفتاح</button></div></section></div>'
  }
  function userModal(u) {
    var isNew = !u; u = u || { role: 'staff', perms: ['posts'], active: true }
    var me = !isNew && u.id === S.uid
    modal('<h3>' + (isNew ? 'إضافة موظف' : 'تعديل ' + esc(u.name)) + '</h3><p>' + (isNew ? 'اديله اسم المستخدم وكلمة السر علشان يدخل.' : 'سيب كلمة السر فاضية لو مش عايز تغيّرها.') + '</p>' +
      '<form class="fields" data-uform><div class="grid2"><div class="field req"><label for="un">الاسم</label><input id="un" required value="' + esc(u.name || '') + '"></div>' +
      '<div class="field req"><label for="uu">اسم المستخدم</label><input id="uu" class="ltr" dir="ltr" autocapitalize="none" required value="' + esc(u.user || '') + '"' + (isNew ? '' : ' readonly') + ' placeholder="sara"></div></div>' +
      '<div class="field' + (isNew || !u.key ? ' req' : '') + '"><label for="upw">كلمة السر' + (isNew || !u.key ? '' : ' الجديدة') + '</label><div class="pw-row"><input id="upw" class="ltr" dir="ltr" type="text" autocomplete="off"><button type="button" class="btn btn-glass" data-genpw>اعمل واحدة</button></div><span class="hint">8 حروف على الأقل، حروف وأرقام. انسخها وابعتها له.</span></div>' +
      (me ? '' : '<div class="field"><label for="ur">النوع</label><select id="ur"><option value="staff"' + (u.role !== 'admin' ? ' selected' : '') + '>موظف: يشوف الأقسام اللي تختارها بس</option><option value="admin"' + (u.role === 'admin' ? ' selected' : '') + '>مدير: كل حاجة + الإعدادات والموظفين</option></select></div>') +
      '<div class="field" data-permbox' + (u.role === 'admin' ? ' hidden' : '') + '><span class="lbl">يقدر يضيف ويعدّل في</span><div class="chips">' + PERMS.map(function (p) { return '<button type="button" class="chip' + ((u.perms || []).indexOf(p[0]) >= 0 ? ' on' : '') + '" data-perm="' + p[0] + '">' + p[1] + '</button>' }).join('') + '</div></div>' +
      (me || isNew ? '' : '<label class="switch"><input type="checkbox" id="ua"' + (u.active !== false ? ' checked' : '') + '> الحساب شغال</label>') +
      '<div class="acts"><button class="btn btn-dark" type="submit">' + ic('check') + ' حفظ</button><button type="button" class="btn btn-glass" data-close>إلغاء</button></div></form>', function (b) {
      $('#ur', b) && $('#ur', b).addEventListener('change', function () { $('[data-permbox]', b).hidden = this.value === 'admin' })
      $('[data-genpw]', b).onclick = function () { $('#upw', b).value = newPassword() }
      $$('[data-perm]', b).forEach(function (x) { x.onclick = function () { x.classList.toggle('on') } })
      $('[data-uform]', b).addEventListener('submit', function (e) {
        e.preventDefault()
        var name = $('#un', b).value.trim(), user = $('#uu', b).value.trim().toLowerCase(), pw = $('#upw', b).value
        var role = me ? 'admin' : $('#ur', b).value, perms = $$('[data-perm].on', b).map(function (x) { return x.dataset.perm })
        var active = me || isNew ? true : $('#ua', b).checked
        if (!name) return toast('اكتب الاسم', true)
        if (!USER_RE.test(user)) return toast('اسم المستخدم: حروف إنجليزي صغيرة وأرقام، 3 حروف على الأقل', true)
        if (isNew && V && V.users.some(function (x) { return x.user === user })) return toast('اسم المستخدم ده موجود، اختار غيره', true)
        if (pw || isNew || !u.key) { var er = checkPw(pw); if (er) return toast(er, true) }
        var btn = $('[type=submit]', b); btn.disabled = true; btn.innerHTML = '<span class="spin" style="width:16px;height:16px"></span> جاري الحفظ…'
        var kRaw = fromB64(S.k)
        ;(pw ? wrapFor(kRaw, pw) : Promise.resolve(null)).then(function (w) {
          return updateVault(function (v) {
            var x = isNew ? { id: 'u' + Date.now().toString(36), user: user, created: new Date().toISOString() } : v.users.filter(function (y) { return y.id === u.id })[0]
            if (!x) throw new Error('الحساب ده اتشال')
            x.name = name; x.role = role; x.perms = role === 'admin' ? [] : perms; x.active = active
            if (w) Object.assign(x, w)
            if (isNew) v.users.push(x)
          }, (isNew ? 'الحسابات: إضافة ' : 'الحسابات: تعديل ') + name)
        }).then(function () { closeModal(); toast(isNew ? 'اتضاف. ابعتله اسم المستخدم وكلمة السر.' : 'اتحفظ'); render() })
          .catch(function (er2) { btn.disabled = false; btn.innerHTML = ic('check') + ' حفظ'; toast('الحفظ ما نجحش: ' + shortErr(er2), true) })
      })
    })
  }
  function removeUser(id) {
    var u = V.users.filter(function (x) { return x.id === id })[0]; if (!u) return
    modal('<h3>حذف ' + esc(u.name) + '؟</h3><p>مش هيقدر يدخل اللوحة تاني. علشان أمان كامل، غيّر مفتاح جيت هاب بعدها.</p><div class="acts"><button class="btn btn-dark" style="background:var(--bad)" data-ok>' + ic('trash') + ' احذف</button><button class="btn btn-glass" data-close>إلغاء</button></div>', function (b) {
      $('[data-ok]', b).onclick = function () {
        this.disabled = true; this.innerHTML = '<span class="spin"></span>'
        updateVault(function (v) { v.users = v.users.filter(function (x) { return x.id !== id }) }, 'الحسابات: حذف ' + u.name)
          .then(function () { closeModal(); toast('اتحذف'); render() }).catch(function (e) { closeModal(); toast('الحذف ما نجحش: ' + shortErr(e), true) })
      }
    })
  }
  function tokenModal() {
    var tokenUrl = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('Yellowstone dashboard') + '&target_name=' + encodeURIComponent(CFG.owner) + '&expires_in=365&contents=write&actions=read'
    modal('<h3>تغيير مفتاح جيت هاب</h3><p>اعمل مفتاح جديد <a href="' + tokenUrl + '" target="_blank" rel="noopener"><b>من هنا</b></a> بنفس الصلاحيات (الريبو ' + esc(CFG.repo) + '، Contents: Read and write، Actions: Read)، والصقه تحت. بعدها امسح المفتاح القديم من جيت هاب.</p>' +
      '<form class="fields" data-tform><div class="field req"><label for="nt">المفتاح الجديد</label><input id="nt" class="ltr" dir="ltr" type="password" autocomplete="off" placeholder="github_pat_…" required></div>' +
      '<label class="switch"><input type="checkbox" id="lock"> اقفل كل الحسابات التانية لحد ما أديهم كلمات سر جديدة</label><span class="hint" style="margin-top:-6px">استخدمها بعد حذف موظف، علشان أي نسخة قديمة عنده ما تشتغلش.</span>' +
      '<div class="field" data-lockpw hidden><label for="cp">كلمة السر بتاعتك (للتأكيد)</label><input id="cp" class="ltr" dir="ltr" type="password" autocomplete="current-password"></div>' +
      '<div class="acts"><button class="btn btn-dark" type="submit">' + ic('check') + ' حفظ المفتاح</button><button type="button" class="btn btn-glass" data-close>إلغاء</button></div></form>', function (b) {
      $('#lock', b).onchange = function () { $('[data-lockpw]', b).hidden = !this.checked }
      $('[data-tform]', b).addEventListener('submit', function (e) {
        e.preventDefault()
        var nt = $('#nt', b).value.trim(), lock = $('#lock', b).checked, cp = $('#cp', b).value
        var btn = $('[type=submit]', b); btn.disabled = true; btn.innerHTML = '<span class="spin" style="width:16px;height:16px"></span> بنجرّب المفتاح…'
        var fail = function (m) { btn.disabled = false; btn.innerHTML = ic('check') + ' حفظ المفتاح'; toast(m, true) }
        fetch(CFG.api + R(''), { headers: { Authorization: 'Bearer ' + nt, Accept: 'application/vnd.github+json' }, cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null }).then(function (repo) {
          if (!repo || !repo.permissions || !repo.permissions.push) return fail('المفتاح ده مش شغال أو مش معاه صلاحية تعديل على الريبو.')
          var me = V.users.filter(function (x) { return x.id === S.uid })[0]
          var kRaw = lock ? rnd(32) : fromB64(S.k)
          var mine = lock ? unwrap(me, cp).catch(function () { throw new Error('كلمة السر غلط') }).then(function () { return wrapFor(kRaw, cp) }) : Promise.resolve(null)
          return mine.then(function (w) { return sealToken(kRaw, nt).then(function (box) { return { w: w, box: box } }) }).then(function (x) {
            token = nt
            return updateVault(function (v) {
              v.token = x.box
              if (lock) v.users.forEach(function (u) { if (u.id === S.uid) Object.assign(u, x.w); else { delete u.key; delete u.salt } })
            }, lock ? 'الحسابات: مفتاح جديد وقفل باقي الحسابات' : 'الحسابات: مفتاح جديد')
          }).then(function () {
            S.token = nt; S.k = toB64(kRaw); saveSession(); closeModal()
            toast(lock ? 'اتغيّر. ادّي كل موظف كلمة سر جديدة من «تعديل».' : 'المفتاح اتغيّر. امسح القديم من جيت هاب.'); render()
          })
        }).catch(function (er) { token = S.token; fail(shortErr(er)) })
      })
    })
  }

  function logout() { S = null; token = null; V = null; store.del(TOKEN_KEY); store.del(SESS_KEY); D.loaded = false; render.setup = ''; render.mode = 'pw'; render() }

  // ---------- render ----------
  function render() {
    var app = $('#app'), r = route()
    if (!token) { app.innerHTML = viewLogin(render.err, render.mode); render.err = ''; return }
    if (render.setup) { app.innerHTML = viewSetup(render.setupErr, render.setup === 'reset'); render.setupErr = ''; return }
    if (!D.loaded) {
      app.innerHTML = '<div class="boot"><div style="text-align:center"><span class="spin"></span><p style="color:var(--slate)">بنجهز اللوحة…</p></div></div>'
      if (!render.loading) {
        render.loading = true
        gh(R('')).then(function (repo) {
          if (!repo.permissions || !repo.permissions.push) throw new Error('المفتاح ده مش معاه صلاحية تعديل على الريبو.')
          return Promise.all([loadAll(), fetchVault()])
        }).then(function (x) {
          render.loading = false
          V = x[1]
          if (!S.viaToken) {
            var u = V && V.users.filter(function (y) { return y.id === S.uid })[0]
            if (!u || u.active === false || !u.key) { logout(); render.err = 'الحساب ده اتقفل أو اتشال. كلم المدير.'; render(); return }
            if (S.salt && u.salt !== S.salt) { logout(); render.err = 'كلمة السر بتاعتك اتغيّرت. ادخل بالجديدة.'; render(); return }
            S.name = u.name; S.role = u.role; S.perms = u.perms || []; S.salt = u.salt; saveSession()
          } else if (!V) render.setup = 'first'
          render()
        }).catch(function (e) {
          render.loading = false
          var m = e.status === 404 ? 'المفتاح مش شايف الريبو ' + CFG.repo + '. اتأكد إنك اخترته في Repository access.' : shortErr(e)
          var wasToken = S && S.viaToken
          S = null; token = null; store.del(TOKEN_KEY); store.del(SESS_KEY); D.loaded = false
          render.err = wasToken ? m : 'مش قادرين نوصل للوحة دلوقتي: ' + m; render.mode = wasToken ? 'token' : 'pw'; render()
        })
      }
      return
    }
    var inner
    var colName = r.name === 'settings' ? 'settings' : COLS[r.name] ? r.name : 'home'
    if (!can(colName)) dirty = false
    if (!can(colName)) inner = emptyHtml('key', 'القسم ده مش متاح ليك', 'لو محتاجه، اطلب من المدير يديك صلاحية.', '')
    else if (r.name === 'home') inner = viewHome()
    else if (r.name === 'settings' && r.action === 'team') inner = viewTeam()
    else if (r.name === 'settings') inner = viewEdit('settings', '')
    else if (COLS[r.name] && r.action === 'new') inner = viewEdit(r.name, '')
    else if (COLS[r.name] && r.action === 'edit') inner = viewEdit(r.name, r.slug)
    else if (COLS[r.name]) inner = viewList(r.name)
    else inner = viewHome()
    if (!(r.action === 'new' || r.action === 'edit' || r.name === 'settings')) F = null
    app.innerHTML = shell(inner)
    document.title = (r.name === 'home' ? 'لوحة التحكم' : (COLS[r.name] ? COLS[r.name].label : 'الإعدادات')) + ' · يلوستون'
  }

  // ---------- events ----------
  document.addEventListener('submit', function (e) {
    var f = e.target
    if (f.matches('[data-setup]')) {
      e.preventDefault()
      var name = $('#sn').value.trim(), user = $('#su').value.trim().toLowerCase(), pw = $('#sp').value, er = checkPw(pw, $('#sp2').value)
      if (!name) er = 'اكتب اسمك'
      else if (!USER_RE.test(user)) er = 'اسم المستخدم: حروف إنجليزي صغيرة وأرقام، 3 حروف على الأقل'
      if (er) { render.setupErr = er; render(); return }
      var sb = $('[data-setupbtn]'); sb.disabled = true; sb.innerHTML = '<span class="spin" style="width:16px;height:16px"></span> جاري الحفظ…'
      setupAdmin(name, user, pw, render.setup === 'reset').then(function () { render.setup = ''; toast('تمام! من هنا ورايح ادخل بـ ' + user + ' وكلمة السر.'); location.hash = '#/home'; render() })
        .catch(function (x) { render.setupErr = 'الحفظ ما نجحش: ' + shortErr(x); render() })
      return
    }
    if (f.matches('[data-mypw]')) {
      e.preventDefault()
      var p0 = $('#mp0').value, p1 = $('#mp1').value, er2 = checkPw(p1, $('#mp2').value)
      if (er2) { toast(er2, true); return }
      var me = V.users.filter(function (x) { return x.id === S.uid })[0], mb = $('button[type=submit]', f)
      mb.disabled = true
      unwrap(me, p0).catch(function () { throw new Error('كلمة السر الحالية غلط') }).then(function (kRaw) { return wrapFor(kRaw, p1) }).then(function (w) {
        return updateVault(function (v) { v.users.forEach(function (u) { if (u.id === S.uid) Object.assign(u, w) }) }, 'الحسابات: تغيير كلمة السر')
      }).then(function () { toast('كلمة السر اتغيّرت'); render() }).catch(function (x) { mb.disabled = false; toast(shortErr(x), true) })
      return
    }
    if (!f.matches('[data-login]')) return
    e.preventDefault()
    if (f.dataset.login === 'token') {
      var v = $('#tk').value.trim(); if (!v) return
      S = { token: v, viaToken: true, role: 'admin', name: 'المدير' }; token = v; saveSession(); render()
      return
    }
    var lb = $('button[type=submit]', f); lb.disabled = true; lb.innerHTML = '<span class="spin" style="width:16px;height:16px"></span> بنتأكد…'
    login($('#lu').value, $('#lp').value).then(function () { D.loaded = false; render() }).catch(function (x) {
      render.err = shortErr(x); render.mode = x.novault ? 'token' : 'pw'; render()
    })
  })
  document.addEventListener('input', function (e) {
    if (e.target.matches('[data-q]')) {
      viewList.q = viewList.q || {}; viewList.q[e.target.dataset.q] = e.target.value
      var pos = e.target.selectionStart; render(); var s = $('[data-q]'); if (s) { s.focus(); s.setSelectionRange(pos, pos) }
      return
    }
    if (e.target.matches('[data-slug]') && F) F.typedSlug = e.target.value
    if (F && F.isNew && COLS[F.c] && e.target.dataset.path === COLS[F.c].title) {
      var sl = $('[data-slug]'); if (sl) { var t1 = $('[data-path="' + COLS[F.c].title + '"][data-loc=ar]'), t2 = $('[data-path="' + COLS[F.c].title + '"][data-loc=en]'); sl.placeholder = slugFor('', { ar: t1 && t1.value, en: t2 && t2.value }) || 'بيتعمل تلقائياً من الاسم' }
    }
    if (e.target.closest('.editor')) dirty = true
  })
  document.addEventListener('change', function (e) {
    var t = e.target
    if (t.matches('[data-iadd]')) {
      var p = t.dataset.iadd; if (!t.files[0]) return
      readImage(t.files[0]).then(function (n) { readForm(); setAt(p, n); rerender() }).catch(function (er) { toast(er.message, true) })
    } else if (t.matches('[data-gadd]')) {
      var gp = t.dataset.gadd, files = Array.prototype.slice.call(t.files)
      Promise.all(files.map(readImage)).then(function (names) {
        readForm(); var arr = getAt(gp) || [], gsub = t.dataset.gsub || 'image'; names.forEach(function (n) { var o = {}; o[gsub] = n; arr.push(o) }); setAt(gp, arr); rerender()
      }).catch(function (er) { toast(er.message, true) })
    }
  })
  // reorder pictures by dragging
  var dragGi = null
  document.addEventListener('dragstart', function (e) { var p = e.target.closest && e.target.closest('[data-gi]'); if (!p) return; dragGi = p.dataset.gi; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragGi) } catch (x) {} p.classList.add('dragging') })
  document.addEventListener('dragend', function () { dragGi = null; $$('.pic.dragging, .pic.drop-on').forEach(function (x) { x.classList.remove('dragging'); x.classList.remove('drop-on') }) })
  document.addEventListener('dragover', function (e) { if (!dragGi) return; var p = e.target.closest && e.target.closest('[data-gi]'); if (p && p.dataset.gi.split('|')[0] === dragGi.split('|')[0]) { e.preventDefault(); $$('.pic.drop-on').forEach(function (x) { x.classList.remove('drop-on') }); p.classList.add('drop-on') } })
  document.addEventListener('drop', function (e) {
    if (!dragGi) return
    var p = e.target.closest && e.target.closest('[data-gi]'); if (!p) return
    e.preventDefault(); e.stopPropagation()
    var a = dragGi.split('|'), b = p.dataset.gi.split('|'); dragGi = null
    if (a[0] === b[0]) moveItem(a[0], Number(a[1]), Number(b[1]))
  }, true)
  document.addEventListener('dragover', function (e) { var d = e.target.closest && e.target.closest('.drop'); if (d) { e.preventDefault(); d.classList.toggle('over', true) } })
  document.addEventListener('dragleave', function (e) { var d = e.target.closest && e.target.closest('.drop'); if (d) d.classList.toggle('over', false) })
  document.addEventListener('drop', function (e) {
    var d = e.target.closest && e.target.closest('.drop'); if (!d) return
    e.preventDefault(); var inp = $('input[type=file]', d); if (!inp || !e.dataTransfer.files.length) return
    var dt = new DataTransfer(); Array.prototype.slice.call(e.dataTransfer.files).forEach(function (f) { dt.items.add(f) }); inp.files = dt.files
    inp.dispatchEvent(new Event('change', { bubbles: true }))
  })
  document.addEventListener('click', function (e) {
    var t = e.target.closest('button, a'); if (!t) return
    if (t.matches('[data-logout]')) { e.preventDefault(); modal('<h3>تخرج من اللوحة؟</h3><p>هتحتاج اسم المستخدم وكلمة السر تاني عشان تدخل من الجهاز ده.</p><div class="acts"><button class="btn btn-dark" data-ok>خروج</button><button class="btn btn-glass" data-close>إلغاء</button></div>', function (b) { $('[data-ok]', b).onclick = function () { closeModal(); logout() } }); return }
    if (t.matches('[data-mode]')) { e.preventDefault(); render.mode = t.dataset.mode; render.err = ''; render(); return }
    if (t.matches('[data-cancelreset]')) { e.preventDefault(); render.setup = ''; render(); return }
    if (t.matches('[data-reset]')) { render.setup = 'reset'; render(); return }
    if (t.matches('[data-uadd]')) { userModal(null); return }
    if (t.matches('[data-uedit]')) { userModal(clone(V.users.filter(function (x) { return x.id === t.dataset.uedit })[0])); return }
    if (t.matches('[data-udel]')) { removeUser(t.dataset.udel); return }
    if (t.matches('[data-tok]')) { tokenModal(); return }
    if (t.matches('[data-add]')) { sheet(addItems()); return }
    if (t.matches('[data-more]')) { sheet([['#/properties', 'الوحدات', 'key', 'properties'], ['#/areas', 'المناطق', 'map', 'areas'], ['#/developers', 'المطوّرون', 'users', 'developers'], ['#/settings', 'الإعدادات', 'gear', 'settings'], [CFG.site, 'افتح الموقع', 'ext', 'home'], ['#logout', 'خروج (' + (S.name || '') + ')', 'out', 'home']].filter(function (x) { return can(x[3]) })); return }
    if (t.matches('[data-del]')) { e.preventDefault(); var x = t.dataset.del.split('|'); remove(x[0], x.slice(1).join('|')); return }
    if (t.matches('[data-f]')) { var y = t.dataset.f.split('|'); viewList.f = viewList.f || {}; viewList.f[y[0]] = y[1]; render(); return }
    if (t.matches('[data-save]')) { e.preventDefault(); save(t.dataset.save); return }
    if (t.matches('.chip') && t.parentNode.dataset.chips) {
      t.classList.toggle('on'); readForm()
      setAt(t.parentNode.dataset.path, $$('.chip.on', t.parentNode).map(function (b) { return b.dataset.v })); dirty = true; return
    }
    if (t.matches('[data-ins]')) {
      var ta = document.getElementById(t.parentNode.dataset.for); if (!ta) return
      var s = ta.selectionStart, before = ta.value.slice(0, s), lineStart = before.lastIndexOf('\n') + 1
      ta.value = ta.value.slice(0, lineStart) + t.dataset.ins + ta.value.slice(lineStart); ta.focus(); ta.setSelectionRange(s + t.dataset.ins.length, s + t.dataset.ins.length); dirty = true; return
    }
    if (t.matches('[data-idel]')) { readForm(); setAt(t.dataset.idel, null); rerender(); return }
    if (t.matches('[data-gmove]')) { var gm = t.dataset.gmove.split('|'); moveItem(gm[0], Number(gm[1]), Number(gm[1]) + Number(gm[2])); return }
    if (t.matches('[data-preview]')) { e.preventDefault(); preview(); return }
    if (t.matches('[data-dup]')) { e.preventDefault(); var dp = t.dataset.dup.split('|'); duplicate(dp[0], dp.slice(1).join('|')); return }
    if (t.matches('[data-gdel]')) { var g = t.dataset.gdel.split('|'); readForm(); var arr = getAt(g[0]) || []; arr.splice(Number(g[1]), 1); setAt(g[0], arr); redraw(); return }
    if (t.matches('[data-radd]')) { readForm(); var ra = getAt(t.dataset.radd) || []; ra.push({}); setAt(t.dataset.radd, ra); rerender(); return }
    if (t.matches('[data-rdel]')) { var rr = t.dataset.rdel.split('|'); readForm(); var rl = getAt(rr[0]) || []; rl.splice(Number(rr[1]), 1); setAt(rr[0], rl); redraw(); return }
    if (t.matches('[data-ilib]')) {
      var path = t.dataset.ilib
      var files = D.mediaFiles.slice().reverse()
      modal('<h3>اختار صورة</h3><p>الصور اللي اترفعت قبل كده.</p><div class="lib">' + files.map(function (f) { return '<button type="button" data-pick="' + esc(f) + '"><img src="' + esc(imgUrl(f)) + '" alt="" loading="lazy"></button>' }).join('') + '</div><div class="acts"><button class="btn btn-glass" data-close>إلغاء</button></div>', function (b) {
        $$('[data-pick]', b).forEach(function (btn) { btn.onclick = function () { closeModal(); readForm(); setAt(path, btn.dataset.pick); rerender() } })
      })
      return
    }
  })

  render()
})()
