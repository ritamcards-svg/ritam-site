/* RITAM CARDS — order.js : form → engine-loadable JSON + WhatsApp summary */
(function () {
  var WA = '918298534951';
  var LS = 'ritam_order_v1';
  var state = { pkg:'premium', theme:'maroon', lang:'both', custom:null };
  var PHOTOS = { groom:'', bride:'', gGroom:'', gBride:'', joint:'', gallery:[] };
  var MAXPX = { groom:900, bride:900, joint:900, gGroom:800, gBride:800, gallery:800 };

  var PKG = {
    basic:   { price:'₹499',   name:'Basic',   note:'Basic · 3 रस्में, गणेश panel, Maps + शगुन QR, 1 revision' },
    premium: { price:'₹999',   name:'Premium', note:'Premium · 6 फोटो, music, Status poster, 2 revision' },
    royal:   { price:'₹1,999', name:'Royal',   note:'Royal · अपने रंग, जितनी रस्में, 2 भाषाएँ, 5 revision, 24 घंटे' }
  };
  var THEME_HI = { maroon:'मैरून', haldi:'हल्दी', pink:'गुलाबी', peacock:'मोर', saffron:'केसरिया', emerald:'हरा' };
  var LANG_HI  = { hi:'हिंदी', en:'English', both:'दोनों' };

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var val = function (n) { var el = $('[name="' + n + '"]'); return el ? el.value.trim() : ''; };

  /* ---------- ceremonies ---------- */
  function evRow(d) {
    d = d || {};
    var wrap = document.createElement('div');
    wrap.className = 'evrow';
    wrap.innerHTML =
      '<input class="in ev-n" type="text" placeholder="रस्म का नाम — जैसे हल्दी" value="' + esc(d.n || '') + '">' +
      '<div class="ev-line">' +
        '<input class="in ev-d" type="date" value="' + esc(d.d || '') + '">' +
        '<input class="in ev-t" type="time" value="' + esc(d.t || '') + '">' +
        '<button type="button" class="ev-x" aria-label="रस्म हटाएँ">✕</button>' +
      '</div>' +
      '<input class="in ev-m" type="text" placeholder="मुहूर्त / नोट (optional)" value="' + esc(d.m || '') + '">';
    return wrap;
  }
  /* ---- image compress (canvas, no server) ---- */
  function compress(file, key) {
    return new Promise(function (resolve, reject) {
      if (!/^image\//.test(file.type)) { reject(new Error('सिर्फ़ फोटो (JPG/PNG) चुनें')); return; }
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var max = MAXPX[key] || 800;
        var sc = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        var cw = Math.max(1, Math.round(img.naturalWidth * sc)), ch = Math.max(1, Math.round(img.naturalHeight * sc));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        var cx = cv.getContext('2d');
        cx.fillStyle = '#fff'; cx.fillRect(0, 0, cw, ch);
        cx.drawImage(img, 0, 0, cw, ch);
        var q = 0.82, out = cv.toDataURL('image/jpeg', q);
        if (!out || out.indexOf('data:image') !== 0) {
          URL.revokeObjectURL(url);
          reject(new Error('इस फोटो को छोटा नहीं कर पाए — दूसरी फोटो चुनें'));
          return;
        }
        while (out.length > 260000 && q > 0.5) { q -= 0.08; out = cv.toDataURL('image/jpeg', q); }
        URL.revokeObjectURL(url);
        resolve({ data: out, kb: Math.round(out.length * 0.75 / 1024) });
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('फोटो नहीं खुल पाई')); };
      img.src = url;
    });
  }

  /* ---- colour helpers ---- */
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgb2hex(r, g, b) {
    function f(v) { v = Math.max(0, Math.min(255, Math.round(v))); return ('0' + v.toString(16)).slice(-2); }
    return '#' + f(r) + f(g) + f(b);
  }
  function shade(hex, k) { var c = hex2rgb(hex); return rgb2hex(c[0] * k, c[1] * k, c[2] * k); }
  function themeLabel() {
    return state.custom ? ('कस्टम ' + state.custom[0] + ' + ' + state.custom[2]) : THEME_HI[state.theme];
  }

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  function addEv(d) {
    var box = $('#evs');
    var row = evRow(d);
    box.appendChild(row);
    row.querySelector('.ev-x').addEventListener('click', function () {
      if ($$('.evrow').length > 1) row.remove(); else notify('कम से कम एक रस्म रखें');
    });
    return row;
  }

  /* ---------- chips ---------- */
  function paintChips() {
    $$('.chip[data-pkg]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.pkg === state.pkg ? 'true' : 'false'); });
    $$('.chip[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.theme === state.theme ? 'true' : 'false'); });
    $$('.chip[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === state.lang ? 'true' : 'false'); });
    var h = $('#pkgHint'); if (h) h.textContent = PKG[state.pkg].note;
  }

  /* ---------- build engine pack ---------- */
  function isoDate() {
    var v = val('date');
    if (!v) return '';
    return v.length === 16 ? v + ':00+05:30' : v;
  }
  function events() {
    return $$('.evrow').map(function (r) {
      var n = r.querySelector('.ev-n').value.trim();
      if (!n) return null;
      var d = r.querySelector('.ev-d').value;
      var t = r.querySelector('.ev-t').value;
      var m = r.querySelector('.ev-m').value.trim();
      var nice = '';
      if (d) {
        var dt = new Date(d + 'T00:00:00+05:30');
        nice = dt.toLocaleDateString('en-GB', { day:'numeric', month:'short', year:'numeric', timeZone:'Asia/Kolkata' });
      }
      var tm = '';
      if (t) {
        var p = t.split(':'), H = +p[0], M = p[1], ap = H >= 12 ? 'PM' : 'AM', h12 = H % 12 || 12;
        tm = h12 + ':' + M + ' ' + ap;
      }
      return { n:{ hi:n, en:n }, d:nice, tm:tm, mu:{ hi:m, en:m }, dc:{ hi:'', en:'' } };
    }).filter(Boolean);
  }

  function collect() {
    var evs = events();
    var groom = {
      n: val('gn'), hn: val('ghn'),
      par: { hi: val('gp'), en: val('gp') },
      fam: { hi: val('gfam'), en: val('gfam') },
      phone: val('phone'), upi: val('upi')
    };
    var bride = {
      n: val('bn'), hn: val('bhn'),
      par: { hi: val('bp'), en: val('bp') },
      fam: { hi: val('bfam'), en: val('bfam') },
      phone: val('phone')
    };
    var venue = {
      name: { hi: val('vname'), en: val('vname') },
      addr: val('vaddr'),
      maps: val('maps')
    };
    var kin = {
      groom: {
        intro: { hi:'जिनके संस्कारों की छाया में हमारा परिवार पल्लवित हुआ।', en:'The family whose values raised our groom.' },
        gp: { hi:'दादा-दादी जी', en:'Grandparents' },
        un: { hi: val('gf') || 'समस्त बड़े-बुज़ुर्ग', en: val('gf') || 'All elders' },
        sib: { hi:'समस्त भाई-बहन', en:'All brothers & sisters' },
        aw: { hi:'समस्त ' + (val('gfam') || 'परिवार') + ' एवं स्नेहीजन', en:'Family & friends' }
      },
      bride: {
        intro: { hi:'मातृकुल के असीम प्रेम और आशीर्वाद सहित।', en:'With the endless love and blessings of our bride\u2019s family.' },
        gp: { hi:'नाना-नानी जी', en:'Grandparents' },
        un: { hi: val('bf') || 'समस्त बड़े-बुज़ुर्ग', en: val('bf') || 'All elders' },
        sib: { hi:'समस्त भाई-बहन', en:'All brothers & sisters' },
        aw: { hi:'समस्त ' + (val('bfam') || 'परिवार') + ' एवं स्नेहीजन', en:'Family & friends' }
      }
    };
    var card = {
      tier: state.pkg === 'royal' ? 'royal' : (state.pkg === 'premium' ? 'premium' : 'basic'),
      builder: false,
      lang: state.lang,
      theme: state.theme,
      allowedHosts: [],
      host: 'groom',
      date: isoDate(),
      durationHrs: 4,
      groom: groom,
      bride: bride,
      venue: venue,
      quote: {
        hi: 'पावन परिणयोत्सव की मांगलिक बेला में आप सपरिवार पधारकर अपने स्नेहिल आशीर्वाद से वधू-वरों को आशीर्वाद प्रदान करें।',
        en: 'At the auspicious hour of this wedding, please grace the occasion with your family and bless the bride and groom.'
      },
      music: '',
      ganesha: '',
      custom: state.custom,
      customCss: '',
      orderPhone: WA,
      orderName: 'RITAM CARDS',
      photos: { groom:PHOTOS.groom, bride:PHOTOS.bride, gGroom:PHOTOS.gGroom, gBride:PHOTOS.gBride,
                joint:PHOTOS.joint, milni:[], sagai:[], gallery:PHOTOS.gallery.slice(0, 6) },
      kin: kin,
      events: evs.length ? evs : [{ n:{hi:'शुभ विवाह',en:'Wedding'}, d:'', tm:'', mu:{hi:'',en:''}, dc:{hi:'',en:''} }]
    };
    var form = {
      gn: val('gn'), ghn: val('ghn'), gp: val('gp'), gfam: val('gfam'), gf: val('gf'),
      bn: val('bn'), bhn: val('bhn'), bp: val('bp'), bfam: val('bfam'), bf: val('bf'),
      date: val('date') ? val('date').replace('T', ' ') : '',
      vname: val('vname'), vaddr: val('vaddr'), maps: val('maps'),
      phone: val('phone'), upi: val('upi'), music: '', orderPhone: WA
    };
    return {
      app: 'ritam-card', version: 1,
      savedAt: new Date().toISOString(),
      card: card,
      form: form,
      meta: { package: PKG[state.pkg].name, theme: THEME_HI[state.theme], lang: LANG_HI[state.lang], note: val('note') }
    };
  }

  /* ---------- validate ---------- */
  function missing() {
    var m = [];
    if (!val('gn') && !val('ghn')) m.push('वर का नाम');
    if (!val('bn') && !val('bhn')) m.push('वधू का नाम');
    if (!val('date')) m.push('शादी की तारीख');
    if (!val('vname')) m.push('स्थल का नाम');
    return m;
  }
  function consentOk() {
    var c = $('#agree');
    if (c && c.checked) return true;
    var box = $('#err');
    if (box) {
      box.hidden = false;
      box.textContent = 'आगे बढ़ने से पहले नीचे "मैं सहमत हूँ" पर टिक करें।';
      var c2 = $('#agree'); if (c2) c2.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    return false;
  }
  function check() {
    var m = missing(), box = $('#err');
    if (m.length) {
      box.hidden = false;
      box.textContent = 'ये भरें: ' + m.join(' · ');
      box.scrollIntoView({ block:'center', behavior:'smooth' });
      return false;
    }
    box.hidden = true;
    return true;
  }

  /* ---------- actions ---------- */
  function fname() {
    var a = (val('gn') || val('ghn') || 'client').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    var b = (val('bn') || val('bhn') || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return 'ritam-' + a + (b ? '-' + b : '') + '.json';
  }
  function download() {
    if (!check() || !consentOk()) return;
    var txt = JSON.stringify(collect(), null, 1);
    var blob = new Blob([txt], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = fname();
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    notify('✔ JSON डाउनलोड हो गई — इसे engine में “Load JSON” से खोलें');
  }
  function copyJson() {
    if (!check() || !consentOk()) return;
    var txt = JSON.stringify(collect(), null, 1);
    var done = function () { notify('✔ JSON copy हो गई'); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, fb);
    else fb();
    function fb() {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      ta.remove(); done();
    }
  }
  function niceDate() {
    var v = val('date');
    if (!v) return '\u2014';
    var dt = new Date(v + (v.length === 16 ? ':00+05:30' : '+05:30'));
    if (isNaN(dt)) return v;
    var d = dt.toLocaleDateString('en-GB', { day:'numeric', month:'long', year:'numeric', timeZone:'Asia/Kolkata' });
    var t = dt.toLocaleTimeString('en-GB', { hour:'numeric', minute:'2-digit', hour12:true, timeZone:'Asia/Kolkata' });
    return d + ', ' + t;
  }
  function waText() {
    var p = PKG[state.pkg];
    var lines = [
      'नमस्ते RITAM CARDS 🙏',
      'नई शादी की details:',
      '',
      'Package: ' + p.name + ' (' + p.price + ')',
      'Theme: ' + themeLabel() + ' · Language: ' + LANG_HI[state.lang],
      '',
      'वर: ' + (val('ghn') || val('gn')) + (val('gn') && val('ghn') ? ' (' + val('gn') + ')' : ''),
      'माता-पिता: ' + (val('gp') || '—'),
      'कुल: ' + (val('gfam') || '—'),
      'वधू: ' + (val('bhn') || val('bn')) + (val('bn') && val('bhn') ? ' (' + val('bn') + ')' : ''),
      'माता-पिता: ' + (val('bp') || '—'),
      'कुल: ' + (val('bfam') || '—'),
      '',
      'तारीख: ' + niceDate(),
      'स्थल: ' + (val('vname') || '—') + (val('vaddr') ? ', ' + val('vaddr') : ''),
      'Maps: ' + (val('maps') || '—'),
      '',
      'रस्में:'
    ];
    var evs = events();
    if (evs.length) evs.forEach(function (e) { lines.push('• ' + e.n.hi + (e.d ? ' — ' + e.d : '') + (e.tm ? ', ' + e.tm : '')); });
    else lines.push('• (अभी तय नहीं)');
    lines.push('', 'शगुन UPI: ' + (val('upi') || '—'), 'RSVP: ' + (val('phone') || '—'));
    if (val('note')) lines.push('', 'नोट: ' + val('note'));
    return lines.join('\n');
  }
  function sendWa() {
    if (!check() || !consentOk()) return;
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(waText()), '_blank', 'noopener');
  }

  function notify(t) {
    var el = $('#toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'toast'; el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = t; el.classList.add('on');
    clearTimeout(notify._t);
    notify._t = setTimeout(function () { el.classList.remove('on'); }, 3200);
  }

  /* ---------- draft ---------- */
  function saveDraft() {
    var d = { state: state, f: {}, evs: [] };
    $$('.in[name]').forEach(function (i) { if (i.value) d.f[i.name] = i.value; });
    [['qName','qname'],['qPhone','qphone'],['qDate','qdate']].forEach(function (pr) {
      var el = $('#' + pr[0]); if (el && el.value) d.f[pr[1]] = el.value;
    });
    d.custom = state.custom;
    $$('.evrow').forEach(function (r) {
      var o = {
        n: r.querySelector('.ev-n').value, d: r.querySelector('.ev-d').value,
        t: r.querySelector('.ev-t').value, m: r.querySelector('.ev-m').value
      };
      if (o.n || o.d) d.evs.push(o);
    });
    try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) {}
  }
  function loadDraft() {
    var raw; try { raw = localStorage.getItem(LS); } catch (e) { return false; }
    if (!raw) return false;
    try {
      var d = JSON.parse(raw);
      if (d.state) { state.pkg = d.state.pkg || state.pkg; state.theme = d.state.theme || state.theme; state.lang = d.state.lang || state.lang; }
      Object.keys(d.f || {}).forEach(function (k) {
        var el = $('[name="' + k + '"]'); if (el) { el.value = d.f[k]; return; }
        var qm = { qname:'#qName', qphone:'#qPhone', qdate:'#qDate' }[k];
        if (qm) { var qe = $(qm); if (qe) qe.value = d.f[k]; }
      });
      if (d.custom && d.custom.length === 5) { state.custom = d.custom;
        var cm = $('#cMain'), ca = $('#cAcc');
        if (cm) cm.value = d.custom[0]; if (ca) ca.value = d.custom[2]; }
      if (d.evs && d.evs.length) { $('#evs').innerHTML = ''; d.evs.forEach(addEv); }
      return true;
    } catch (e) { return false; }
  }

  /* ---------- init ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-pkg],[data-theme],[data-lang]');
    if (!b) return;
    if (b.dataset.pkg) state.pkg = b.dataset.pkg;
    if (b.dataset.theme) { state.theme = b.dataset.theme; state.custom = null;
      var ch = $('#cHint'); if (ch) ch.textContent = 'नीचे दिए 6 रंग पसंद न हों तो अपना रंग चुनें — card उसी में बनेगा।'; }
    if (b.dataset.lang) state.lang = b.dataset.lang;
    paintChips(); saveDraft();
  });

  document.addEventListener('input', function () { saveDraft(); });
  $('#addEv').addEventListener('click', function () { addEv(); saveDraft(); });
  /* ---------- quick order ---------- */
  function quickMsg() {
    var p = PKG[state.pkg];
    var nm = ($('#qName') && $('#qName').value.trim()) || '';
    var ph = ($('#qPhone') && $('#qPhone').value.trim()) || '';
    var dt = ($('#qDate') && $('#qDate').value) || '';
    return [
      'नमस्ते RITAM CARDS 🙏',
      'मैं order करना चाहता/चाहती हूँ।',
      'नाम: ' + (nm || '—'),
      'WhatsApp: ' + (ph || '—'),
      'तारीख (अंदाज़न): ' + (dt ? dt.split('-').reverse().join('/') : 'तय नहीं'),
      'Package: ' + p.name + ' (' + p.price + ')',
      'Theme: ' + themeLabel() + ' · Language: ' + LANG_HI[state.lang],
      '',
      'पूरी details (नाम, रस्में, स्थल, UPI) मिलते ही भेज दूँगा।'
    ].join('\n');
  }
  var qw = $('#qWa');
  if (qw) qw.addEventListener('click', function () {
    var nm = ($('#qName') && $('#qName').value.trim()) || '';
    var ph = ($('#qPhone') && $('#qPhone').value.trim()) || '';
    if (!consentOk()) return;
    if (!nm || !ph) {
      var box = $('#err');
      box.hidden = false;
      box.textContent = 'नाम और WhatsApp नंबर भरें — बाकी बाद में भर सकते हैं।';
      box.scrollIntoView({ block: 'center', behavior: 'smooth' });
      return;
    }
    window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(quickMsg()), '_blank', 'noopener');
  });
  var qf = $('#qFull');
  if (qf) qf.addEventListener('click', function () {
    $('#frm').scrollIntoView({ behavior: 'smooth', block: 'start' });
    var first = $('[name="ghn"]');
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 420);
  });

  /* ---------- photos ---------- */
  function pinfo() {
    var el = $('#pinfo'); if (!el) return;
    var n = ['groom', 'bride', 'joint', 'gGroom', 'gBride'].filter(function (k) { return PHOTOS[k]; }).length + PHOTOS.gallery.length;
    var kb = 0;
    ['groom', 'bride', 'joint', 'gGroom', 'gBride'].forEach(function (k) { if (PHOTOS[k]) kb += PHOTOS[k].length * 0.75 / 1024; });
    PHOTOS.gallery.forEach(function (g) { kb += g.length * 0.75 / 1024; });
    el.innerHTML = n
      ? ('✔ ' + n + ' फोटो जुड़ गईं · कुल ' + Math.round(kb) + ' KB (छोटी कर दी गईं) · <b>चाहें तो हटा भी सकते हैं</b>')
      : 'कोई फोटो नहीं देनी? — कोई बात नहीं, आगे बढ़ें।';
  }

  $$('.pslot').forEach(function (slot) {
    var key = slot.dataset.k;
    var input = slot.querySelector('input[type=file]');
    var img = slot.querySelector('img');
    var x = slot.querySelector('.px');
    input.addEventListener('change', function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      if (key === 'gallery' && files.length > 6) files = files.slice(0, 6);
      var jobs = files.map(function (f) { return compress(f, key); });
      Promise.all(jobs).then(function (res) {
        if (key === 'gallery') {
          PHOTOS.gallery = res.map(function (r) { return r.data; }).slice(0, 6);
          img.src = PHOTOS.gallery[0];
        } else {
          PHOTOS[key] = res[0].data;
          img.src = res[0].data;
        }
        img.hidden = false; x.hidden = false;
        slot.classList.add('has');
        pinfo(); saveDraft();
        notify('✔ फोटो जुड़ गई — छोटी कर दी गई');
      }).catch(function (err) { notify('⚠ ' + err.message); });
      input.value = '';
    });
    x.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (key === 'gallery') PHOTOS.gallery = []; else PHOTOS[key] = '';
      img.hidden = true; x.hidden = true; img.removeAttribute('src');
      slot.classList.remove('has');
      pinfo(); saveDraft();
    });
  });
  var sp = $('#skipPhotos');
  if (sp) sp.addEventListener('click', function () {
    var f = $('#frm'); if (f) f.querySelector('[name="date"]').scrollIntoView({ behavior: 'smooth', block: 'center' });
    notify('ठीक है — फोटो के बिना भी card बन जाएगा');
  });

  /* ---------- custom colour ---------- */
  function applyCustomColour() {
    var m = ($('#cMain') && $('#cMain').value) || '#6a1624';
    var a = ($('#cAcc') && $('#cAcc').value) || '#D4AF37';
    state.custom = [m, shade(m, 0.55), a, shade(m, 0.55), shade(m, 1.45)];
    state.theme = 'maroon';
    var h = $('#cHint');
    if (h) h.innerHTML = 'आपका रंग लग गया — <b>' + m + '</b> और accent <b>' + a + '</b>। नीचे के 6 रंग दबाने पर यह हट जाएगा।';
    paintChips(); saveDraft();
  }
  ['#cMain', '#cAcc'].forEach(function (sel) {
    var el = $(sel); if (el) el.addEventListener('input', applyCustomColour);
  });
  var cu = $('#cUse'); if (cu) cu.addEventListener('click', function () { applyCustomColour(); notify('✔ आपका रंग चुन लिया'); });

  /* home page ke studio se aaya custom rang */
  try {
    var cp = new URLSearchParams(location.search);
    var c1 = cp.get('c1'), c2 = cp.get('c2');
    if (c1 && /^#[0-9a-f]{6}$/i.test(c1)) {
      var m1 = $('#cMain'), m2 = $('#cAcc');
      if (m1) m1.value = c1;
      if (c2 && /^#[0-9a-f]{6}$/i.test(c2) && m2) m2.value = c2;
      applyCustomColour();
    }
  } catch (e) {}

  $('#dl').addEventListener('click', download);
  $('#cp').addEventListener('click', copyJson);
  $('#wa').addEventListener('click', sendWa);

  try {
    var qp = new URLSearchParams(location.search);
    if (qp.get('pkg') && PKG[qp.get('pkg')]) state.pkg = qp.get('pkg');
    if (qp.get('theme') && THEME_HI[qp.get('theme')]) state.theme = qp.get('theme');
    if (qp.get('lang') && LANG_HI[qp.get('lang')]) state.lang = qp.get('lang');
  } catch (e) {}

  var had = loadDraft();
  if (!had) { addEv({ n:'हल्दी' }); addEv({ n:'शुभ विवाह' }); }
  paintChips();
  pinfo();
  $('#yr').textContent = new Date().getFullYear();
  if (had) notify('पिछला draft लोड हो गया');

  window.__collect = collect; /* for tests */
})();
