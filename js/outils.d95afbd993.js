/* Menu mobile, recherche dans le site et réglages d'affichage.
   Sans JavaScript, le menu reste déplié et ces boutons ne sont pas affichés. */
(function () {
  var root = document.documentElement;
  var en = root.lang === 'en';
  var nav = document.querySelector('.site-header nav');
  var bMenu = document.querySelector('.t-menu');
  var bFind = document.querySelector('.t-find');
  var bView = document.querySelector('.t-view');
  if (!nav || !bFind || !bView) return;

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }

  /* Menu (petits écrans) */
  function menu(open) {
    nav.classList.toggle('open', open);
    bMenu.setAttribute('aria-expanded', String(open));
  }
  bMenu.addEventListener('click', function () { menu(bMenu.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); bMenu.focus(); }
  });

  /* Fenêtre modale commune : Échap, clic à l'extérieur ou bouton « Fermer » */
  function dialog(id, title) {
    var d = el('dialog', { 'class': 'dlg', id: id, 'aria-labelledby': id + '-t' });
    var head = el('div', { 'class': 'dlg-head' });
    head.appendChild(el('h2', { id: id + '-t' }, title));
    var close = el('button', { type: 'button', 'class': 'dlg-close' }, en ? 'Close' : 'Fermer');
    close.addEventListener('click', function () { d.close(); });
    head.appendChild(close);
    d.appendChild(head);
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
    document.body.appendChild(d);
    return d;
  }

  /* Affichage */
  var KEY = 'ah-affichage';
  var view = null;
  function prefs() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  var state = prefs();
  function apply() {
    if (state.theme) root.setAttribute('data-theme', state.theme); else root.removeAttribute('data-theme');
    if (state.taille) root.setAttribute('data-taille', state.taille); else root.removeAttribute('data-taille');
    if (state.aere) root.setAttribute('data-aere', ''); else root.removeAttribute('data-aere');
    try {
      if (state.theme || state.taille || state.aere) localStorage.setItem(KEY, JSON.stringify(state));
      else localStorage.removeItem(KEY);
    } catch (e) {}
    window.dispatchEvent(new Event('resize'));
  }
  function choices(name, legend, list) {
    var f = el('fieldset');
    f.appendChild(el('legend', {}, legend));
    list.forEach(function (o) {
      var l = el('label'), i = el('input', { type: 'radio', name: name, value: o[0] });
      i.checked = (state[name] || '') === o[0];
      i.addEventListener('change', function () { if (o[0]) state[name] = o[0]; else delete state[name]; apply(); });
      l.appendChild(i);
      l.appendChild(el('span', {}, o[1]));
      f.appendChild(l);
    });
    return f;
  }
  function buildView() {
    view = dialog('affichage', en ? 'Display' : 'Affichage');
    var form = el('form');
    form.appendChild(choices('taille', en ? 'Text size' : 'Taille du texte',
      [['', en ? 'Normal' : 'Normale'], ['1', en ? 'Large' : 'Grande'], ['2', en ? 'Larger' : 'Très grande'], ['3', en ? 'Largest' : 'Maximale']]));
    form.appendChild(choices('theme', en ? 'Colours' : 'Couleurs',
      [['', en ? 'Same as device' : "Comme l'appareil"], ['light', en ? 'Light' : 'Clair'], ['dark', en ? 'Dark' : 'Sombre']]));
    var f = el('fieldset'), l = el('label'), c = el('input', { type: 'checkbox' });
    f.appendChild(el('legend', {}, en ? 'Spacing' : 'Espacement'));
    c.checked = !!state.aere;
    c.addEventListener('change', function () { if (c.checked) state.aere = true; else delete state.aere; apply(); });
    l.appendChild(c);
    l.appendChild(el('span', {}, en ? 'More space between letters, words and lines' : 'Plus d\'espace entre les lettres, les mots et les lignes'));
    f.appendChild(l);
    form.appendChild(f);
    var reset = el('button', { type: 'button', 'class': 'dlg-reset' }, en ? 'Reset' : 'Rétablir');
    reset.addEventListener('click', function () {
      state = {};
      apply();
      form.querySelectorAll('input').forEach(function (i) { i.checked = i.type === 'radio' && i.value === ''; });
    });
    form.appendChild(reset);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    view.appendChild(form);
  }
  bView.addEventListener('click', function () { if (!view) buildView(); view.showModal(); });

  /* Recherche : l'index n'est téléchargé qu'à la première ouverture */
  var find = null, input, list, status, index = null, timer;
  function norm(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, ' ').replace(/[‐‑–]/g, '-').toLowerCase(); }
  function load() {
    fetch(bFind.getAttribute('data-index')).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    }).then(function (j) {
      var ui = en ? 'en' : 'fr';
      index = j.filter(function (p) { return p.l === ui || !p.alt; });
      index.forEach(function (p) { if (en && p.te) { p.x = p.t + '. ' + p.x; p.t = p.te; p.tl = 'en'; } p.nt = norm(p.t); p.nh = norm(p.h); p.nx = norm(p.x); });
      run();
    }).catch(function () {
      status.textContent = en ? 'Search is unavailable. Please use the menu.' : 'La recherche est indisponible. Utilisez le menu.';
    });
  }
  function snippet(p, w) {
    var i = p.nx.indexOf(w);
    if (i < 0) return p.d;
    // Les positions coïncident sauf ligatures : l'extrait est approché, puis coupé aux espaces.
    var a = Math.max(0, i - 60), s = p.x.slice(a, i + 110);
    if (a > 0) s = '… ' + s.slice(s.indexOf(' ') + 1);
    return s.slice(0, s.lastIndexOf(' ')) + ' …';
  }
  function run() {
    var q = norm(input.value).trim();
    list.textContent = '';
    if (!index) { status.textContent = q ? (en ? 'Loading…' : 'Chargement…') : ''; return; }
    if (q.length < 2) { status.textContent = ''; return; }
    var words = q.split(/\s+/);
    var hits = [];
    index.forEach(function (p) {
      var score = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i], s = 0;
        if (p.nt.indexOf(w) >= 0) s += 10;
        if (p.nh.indexOf(w) >= 0) s += 4;
        if (p.nx.indexOf(w) >= 0) s += 1;
        if (!s) return;
        score += s;
      }
      if (p.nt.indexOf(q) >= 0) score += 10;
      if (p.k[0] !== 'Page') score += 6; // un cours ou un article précis passe avant les pages générales
      hits.push([score, p]);
    });
    hits.sort(function (a, b) { return b[0] - a[0]; });
    var n = hits.length;
    status.textContent = n
      ? (en ? n + (n > 1 ? ' pages found' : ' page found') : n + (n > 1 ? ' pages trouvées' : ' page trouvée'))
      : (en ? 'No page found. Try another word, for example “Douglas”.' : 'Aucune page trouvée. Essayez un autre mot, par exemple « Douglas ».');
    hits.slice(0, 12).forEach(function (h) {
      var p = h[1], li = el('li'), a = el('a', { href: p.u }, p.t);
      if (p.l !== root.lang) { a.setAttribute('lang', p.tl || p.l); a.setAttribute('hreflang', p.l); }
      li.appendChild(a);
      li.appendChild(el('span', { 'class': 'k' }, p.k[en ? 1 : 0]));
      li.appendChild(el('p', p.l !== root.lang ? { lang: p.l } : {}, snippet(p, words[0])));
      if (p.pdf) li.appendChild(el('a', { href: p.pdf, 'class': 'tag', 'aria-label': 'PDF : ' + p.t }, 'PDF'));
      list.appendChild(li);
    });
  }
  function buildFind() {
    find = dialog('chercher', en ? 'Search this site' : 'Chercher dans le site');
    var form = el('form', { role: 'search' });
    form.appendChild(el('label', { 'for': 'q' }, en ? 'Course, paper, topic or co-author' : 'Cours, article, thème ou coauteur'));
    input = el('input', { type: 'search', id: 'q', autocomplete: 'off', spellcheck: 'false', autofocus: '' });
    form.appendChild(input);
    status = el('p', { role: 'status', 'class': 'found' });
    list = el('ol', { 'class': 'hits' });
    find.appendChild(form);
    find.appendChild(status);
    find.appendChild(list);
    // Échap ferme la fenêtre du premier coup (Chrome viderait d'abord le champ)
    input.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); find.close(); } });
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(run, 150); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTimeout(timer);
      run();
      var first = list.querySelector('a');
      if (first) first.focus();
    });
    list.addEventListener('click', function (e) { if (e.target.closest('a')) find.close(); });
  }
  bFind.addEventListener('click', function () {
    if (!find) buildFind();
    if (!index) load();
    find.showModal();
    input.focus();
    input.select();
  });
})();
