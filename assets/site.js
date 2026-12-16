/* RITAM CARDS — site.js (no libraries, ~3KB) */
(function () {
  var WA = '918298534951';
  var THEMES = {
    maroon:  { bg:'#4A0E17', bg2:'#2a060b', ac:'#D4AF37', hi:'मैरून' },
    haldi:   { bg:'#1f4a1c', bg2:'#0b2209', ac:'#F2C200', hi:'हल्दी' },
    pink:    { bg:'#5a1233', bg2:'#25071a', ac:'#F2B8C6', hi:'गुलाबी' },
    peacock: { bg:'#0b3d4a', bg2:'#041a21', ac:'#D9B44A', hi:'मोर' },
    saffron: { bg:'#5a2a08', bg2:'#241003', ac:'#FF9933', hi:'केसरिया' },
    emerald: { bg:'#0e4a3a', bg2:'#04201a', ac:'#E6D28A', hi:'हरा' }
  };
  var PKG = {
    basic:   { price:'₹499',   name:'Basic',   note:'Basic package' },
    premium: { price:'₹999',   name:'Premium', note:'Premium package' },
    royal:   { price:'₹1,999', name:'Royal',   note:'Royal package' }
  };
  var LANG = { hi:'हिंदी', en:'English', both:'दोनों' };

  var state = { theme:'maroon', lang:'both', pkg:'premium', custom:null };

  function hex2rgb(h) {
    h = String(h).replace('#','');
    if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
    return [parseInt(h.slice(0,2),16), parseInt(h.slice(2,4),16), parseInt(h.slice(4,6),16)];
  }
  function rgb2hex(r,g,b) {
    function f(v){ v = Math.max(0,Math.min(255,Math.round(v))); return ('0'+v.toString(16)).slice(-2); }
    return '#'+f(r)+f(g)+f(b);
  }
  function shade(hex,k){ var c = hex2rgb(hex); return rgb2hex(c[0]*k, c[1]*k, c[2]*k); }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function paint() {
    var t = state.custom
      ? { bg: state.custom[0], bg2: shade(state.custom[0], 0.55), ac: state.custom[1], hi: 'कस्टम' }
      : THEMES[state.theme];
    var pv = $('#pv');
    if (pv) {
      pv.style.setProperty('--pv-bg', t.bg);
      pv.style.setProperty('--pv-bg2', t.bg2);
      pv.style.setProperty('--pv-ac', t.ac);
    }
    var p = PKG[state.pkg];
    var price = $('#pkgPrice'); if (price) price.textContent = p.price;
    var note = $('#pkgNote'); if (note) note.textContent = '· ' + p.note;

    var msg =
      'नमस्ते RITAM CARDS 🙏\n' +
      'मुझे wedding card बनवाना है।\n' +
      'Package: ' + p.name + ' (' + p.price + ')\n' +
      'Theme: ' + t.hi + ' · Language: ' + LANG[state.lang] + '\n' +
      'शादी की तारीख: ______\n' +
      'कृपया sample और details भेजें।';
    var waUrl = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg);
    var el2 = $('#orderWa');
    var link = 'order.html?pkg=' + state.pkg + '&theme=' + state.theme + '&lang=' + state.lang;
    if (state.custom) link += '&c1=' + encodeURIComponent(state.custom[0]) + '&c2=' + encodeURIComponent(state.custom[1]);
    if (el2) el2.setAttribute('href', link);
    var st2 = $('#stickyWa');
    if (st2) st2.setAttribute('href', link);
    var sp = $('#stickyPkg'); if (sp) sp.textContent = p.name + ' ' + p.price;
    var st = $('.sticky .txt'); if (st) st.innerHTML = '<b>' + p.name + ' ' + p.price + '</b><br>' + t.hi + ' · ' + LANG[state.lang];
    var wab = $('#stickyWa'); if (wab) wab.textContent = 'आगे बढ़ें';

    $$('.chip[data-theme]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.theme === state.theme ? 'true' : 'false'); });
    $$('.chip[data-lang]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lang === state.lang ? 'true' : 'false'); });
    $$('.chip[data-pkg], .pack[data-pkg]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.pkg === state.pkg ? 'true' : 'false'); });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-theme],[data-lang],[data-pkg]');
    if (!b) return;
    if (b.dataset.theme) { state.theme = b.dataset.theme; state.custom = null; }
    if (b.dataset.lang) state.lang = b.dataset.lang;
    if (b.dataset.pkg) state.pkg = b.dataset.pkg;
    paint();
  });

  var nameEl = $('#sName');
  if (nameEl) {
    nameEl.addEventListener('input', function () {
      var v = nameEl.value.trim();
      var pv = $('#pvName');
      if (!pv) return;
      if (!v) { pv.innerHTML = 'राघव<br>एवं अवंतिका'; return; }
      var parts = v.split(/\s+(?:एवं|evam|and|&)\s+/i);
      pv.textContent = '';
      if (parts.length === 2) {
        pv.appendChild(document.createTextNode(parts[0]));
        pv.appendChild(document.createElement('br'));
        pv.appendChild(document.createTextNode('एवं ' + parts[1]));
      } else {
        pv.textContent = v;
      }
    });
  }

  ['#sC1', '#sC2'].forEach(function (sel) {
    var el = $(sel);
    if (!el) return;
    el.addEventListener('input', function () {
      var c1 = $('#sC1') ? $('#sC1').value : '#6a1624';
      var c2 = $('#sC2') ? $('#sC2').value : '#D4AF37';
      state.custom = [c1, c2];
      paint();
    });
  });

  var y = $('#yr'); if (y) y.textContent = new Date().getFullYear();
  paint();
})();
