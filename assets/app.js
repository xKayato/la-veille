/* La Veille — rendu des éditions, archives et récaps (site statique, sans dépendance) */
(function () {
  'use strict';

  var THEMES = [
    { id: 't01', nom: '01 · Charte Thomas', fonts: '' },
    { id: 't02', nom: '02 · Quotidien', fonts: 'family=Playfair+Display:wght@700;900&family=Source+Serif+4:ital,wght@0,400;0,700;1,400' },
    { id: 't05', nom: '05 · Console SOC', fonts: 'family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans:ital,wght@0,400;0,600;0,700;1,400' },
    { id: 't08', nom: '08 · Néon nuit', fonts: 'family=Inter:ital,wght@0,400;0,600;1,400&family=Sora:wght@600;800' },
    { id: 't12', nom: '12 · Zine rétro', fonts: 'family=Press+Start+2P&family=Rubik:ital,wght@0,400;0,600;0,800;1,400' },
    { id: 't15', nom: '15 · Magazine tech', fonts: 'family=Archivo:ital,wght@0,400;0,600;0,900;1,400' }
  ];

  var RUBS = [
    { id: 'cyber', titre: 'Cybersécurité', court: 'Cyber' },
    { id: 'ia', titre: 'IA & découvertes', court: 'IA' },
    { id: 'github', titre: 'GitHub : ça monte', court: 'GitHub' },
    { id: 'jeux', titre: 'Jeux vidéo : portages & recomp', court: 'Jeux' },
    { id: 'selfhosted', titre: 'Self-hosted & homelab', court: 'Self-hosted' },
    { id: 'tech', titre: 'Tech & matériel', court: 'Tech' },
    { id: 'regle', titre: 'Réglementation & numérique', court: 'Réglementation' },
    { id: 'bonsplans', titre: 'Jeux gratuits & bons plans', court: 'Bons plans' },
    { id: 'outil', titre: "L'outil du jour", court: 'Outil' },
    { id: 'chiffre', titre: 'Le chiffre du jour', court: 'Chiffre' }
  ];
  var RUB = {}; RUBS.forEach(function (r) { RUB[r.id] = r; });
  var SEV = { critique: 'Critique', elevee: 'Élevée', surveiller: 'À surveiller' };

  /* ---------- Préférences (enregistrées dans le navigateur) ---------- */
  var KEY = 'laveille.prefs.v1';
  function loadPrefs() {
    var p = {};
    try { p = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { p = {}; }
    if (!p.theme || !THEMES.some(function (t) { return t.id === p.theme; })) p.theme = 't01';
    if (p.mode !== 'light' && p.mode !== 'dark') {
      p.mode = (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }
    p.read = !!p.read;
    p.scale = Math.min(3, Math.max(-1, +p.scale || 0));
    if (!Array.isArray(p.hidden)) p.hidden = [];
    return p;
  }
  var prefs = loadPrefs();
  function savePrefs() {
    try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* stockage indisponible */ }
    try { document.cookie = 'laveille_theme=' + prefs.theme + '-' + prefs.mode + ';path=/;max-age=31536000;SameSite=Lax'; } catch (e) { }
  }
  function isShown(id) { return prefs.hidden.indexOf(id) === -1; }

  function applyPrefs() {
    var b = document.body;
    b.setAttribute('data-theme', prefs.theme);
    b.setAttribute('data-mode', prefs.mode);
    b.setAttribute('data-read', prefs.read ? '1' : '0');
    b.style.setProperty('--scale', String(1 + prefs.scale * 0.1));
    var th = THEMES.filter(function (t) { return t.id === prefs.theme; })[0];
    var link = document.getElementById('theme-fonts');
    if (th.fonts) {
      var href = 'https://fonts.googleapis.com/css2?' + th.fonts + '&display=swap';
      if (!link) { link = document.createElement('link'); link.id = 'theme-fonts'; link.rel = 'stylesheet'; document.head.appendChild(link); }
      if (link.getAttribute('href') !== href) link.setAttribute('href', href);
    } else if (link) { link.remove(); }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(b).getPropertyValue('--bg').trim() || '#000');
  }

  /* ---------- Outils ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function md(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }
  function url(u) { return /^https?:\/\//i.test(u || '') ? esc(u) : '#'; }
  function qs(name) { return new URLSearchParams(location.search).get(name); }
  function getJSON(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(path + ' : ' + r.status);
      return r.json();
    });
  }
  var JOURS = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  var COURT = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  var MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  var JM = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
  function d(iso) { return new Date(iso.length === 10 ? iso + 'T12:00:00+01:00' : iso); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function nf(n) { return new Intl.NumberFormat('fr-FR').format(n); }

  /* ---------- Barre de réglages ---------- */
  function toolbar(page) {
    var opts = THEMES.map(function (t) {
      return '<option value="' + t.id + '"' + (t.id === prefs.theme ? ' selected' : '') + '>' + esc(t.nom) + '</option>';
    }).join('');
    var checks = RUBS.map(function (r) {
      return '<label><input type="checkbox" data-rub="' + r.id + '"' + (isShown(r.id) ? ' checked' : '') + '> ' + esc(r.titre) + '</label>';
    }).join('');
    function cur(p) { return page === p ? ' aria-current="page"' : ''; }
    return '<div class="wrap">' +
      '<a class="brand" href="index.html">La Veille</a>' +
      '<nav class="pages" aria-label="Pages"><a href="index.html"' + cur('edition') + '>Édition</a><a href="archives.html"' + cur('archives') + '>Archives</a><a href="semaine.html"' + cur('semaine') + '>Récap semaine</a></nav>' +
      '<div class="tb-group">' +
      '<label class="sr" for="tb-theme">Thème</label><select id="tb-theme" class="tb-select">' + opts + '</select>' +
      '<button type="button" class="tb-btn" id="tb-mode" aria-pressed="' + (prefs.mode === 'dark') + '">' + (prefs.mode === 'dark' ? 'Mode clair' : 'Mode sombre') + '</button>' +
      '<button type="button" class="tb-btn" id="tb-read" aria-pressed="' + prefs.read + '">Mode lecture</button>' +
      '<button type="button" class="tb-btn" id="tb-minus" aria-label="Réduire la taille du texte">A−</button>' +
      '<button type="button" class="tb-btn" id="tb-plus" aria-label="Agrandir la taille du texte">A+</button>' +
      '<details class="rub-panel"><summary class="tb-btn">Rubriques</summary><div class="panel" role="group" aria-label="Rubriques affichées">' + checks +
      '<div class="panel-actions"><button type="button" class="tb-btn" id="tb-all">Tout afficher</button></div></div></details>' +
      '</div></div>';
  }
  function bindToolbar(rerender) {
    var bar = document.getElementById('toolbar');
    bar.querySelector('#tb-theme').addEventListener('change', function (e) { prefs.theme = e.target.value; savePrefs(); applyPrefs(); });
    bar.querySelector('#tb-mode').addEventListener('click', function (e) {
      prefs.mode = prefs.mode === 'dark' ? 'light' : 'dark'; savePrefs(); applyPrefs();
      e.currentTarget.textContent = prefs.mode === 'dark' ? 'Mode clair' : 'Mode sombre';
      e.currentTarget.setAttribute('aria-pressed', String(prefs.mode === 'dark'));
    });
    bar.querySelector('#tb-read').addEventListener('click', function (e) {
      prefs.read = !prefs.read; savePrefs(); applyPrefs(); e.currentTarget.setAttribute('aria-pressed', String(prefs.read));
    });
    bar.querySelector('#tb-minus').addEventListener('click', function () { prefs.scale = Math.max(-1, prefs.scale - 1); savePrefs(); applyPrefs(); });
    bar.querySelector('#tb-plus').addEventListener('click', function () { prefs.scale = Math.min(3, prefs.scale + 1); savePrefs(); applyPrefs(); });
    bar.querySelectorAll('input[data-rub]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var id = cb.getAttribute('data-rub');
        prefs.hidden = prefs.hidden.filter(function (x) { return x !== id; });
        if (!cb.checked) prefs.hidden.push(id);
        savePrefs(); rerender();
      });
    });
    bar.querySelector('#tb-all').addEventListener('click', function () {
      prefs.hidden = []; savePrefs();
      bar.querySelectorAll('input[data-rub]').forEach(function (cb) { cb.checked = true; });
      rerender();
    });
    document.addEventListener('click', function (e) {
      var det = bar.querySelector('.rub-panel');
      if (det.open && !det.contains(e.target)) det.open = false;
    });
  }

  /* ---------- Morceaux communs ---------- */
  function sevBadge(s) { return s && SEV[s] ? '<span class="badge sev ' + s + '">' + SEV[s].toUpperCase() + '</span>' : ''; }
  function image(it, cls) {
    var im = it.image;
    if (!im && it.github && it.github.repo) {
      im = { url: 'https://opengraph.githubassets.com/1/' + it.github.repo, credit: 'Aperçu GitHub', alt: 'Aperçu du dépôt ' + it.github.repo, contain: true };
    }
    if (!im || !im.url) return '';
    return '<figure class="media' + (im.contain ? ' contain' : '') + (cls ? ' ' + cls : '') + '"><img src="' + url(im.url) + '" alt="' + esc(im.alt || '') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest(\'figure\').remove()">' +
      (im.credit ? '<figcaption>' + esc(im.credit) + '</figcaption>' : '') + '</figure>';
  }
  function source(it) {
    var s = it.source; if (!s || !s.url) return '';
    return '<p class="src"><a href="' + url(s.url) + '" target="_blank" rel="noopener">Source : ' + esc(s.nom || 'article') + ' ↗</a>' + (s.date ? ' <span class="d">· ' + esc(s.date) + '</span>' : '') + '</p>';
  }
  function paras(arr) { return (arr || []).map(function (p) { return '<p>' + md(p) + '</p>'; }).join(''); }
  function ghLine(g) {
    if (!g) return '';
    var bits = ['<span class="stars">★ ' + nf(g.etoiles || 0) + (g.gain ? ' (+' + nf(g.gain) + ')' : '') + '</span>'];
    if (g.langage) bits.push('<span>' + esc(g.langage) + '</span>');
    if (g.licence) bits.push('<span>' + esc(g.licence) + '</span>');
    if (g.cree_le) bits.push('<span>créé le ' + esc(g.cree_le) + '</span>');
    return '<div class="gh"><a href="https://github.com/' + esc(g.repo) + '" target="_blank" rel="noopener"><strong>' + esc(g.repo) + '</strong></a>' + bits.join('') + '</div>';
  }
  function card(it, rubId, i) {
    var label = (RUB[rubId] ? RUB[rubId].court.toLowerCase().replace(/[^a-z]/g, '') : 'item') + '_' + (i + 1) + '.md';
    var tags = (it.tags || []).map(function (t) { return '<span class="badge">' + esc(t) + '</span>'; }).join('');
    return '<article class="card" id="' + esc(it.id) + '"' + (it.criticite ? ' data-sev="' + esc(it.criticite) + '"' : '') + '>' +
      '<div class="bar">' + esc(label) + '</div><div class="card-body">' +
      image(it) +
      ((it.criticite || tags) ? '<div class="meta">' + sevBadge(it.criticite) + tags + '</div>' : '') +
      '<h3>' + md(it.titre) + '</h3>' + ghLine(it.github) +
      (it.chapo ? '<p class="chapo">' + md(it.chapo) + '</p>' : '') + paras(it.texte) +
      (it.pourquoi ? '<p class="why"><b>Pourquoi ça compte —</b> ' + md(it.pourquoi) + '</p>' : '') +
      (it.attention ? '<p class="warn">' + md(it.attention) + '</p>' : '') +
      source(it) + '</div></article>';
  }
  function footer(ed) {
    return '<footer class="foot"><span>' + esc(ed && ed.genere_le ? 'Généré automatiquement par Claude le ' + COURT.format(d(ed.genere_le)) + ' — vérifiez les sources.' : 'Généré automatiquement par Claude — vérifiez les sources.') + '</span>' +
      '<span><a href="archives.html">Éditions précédentes</a> · <a href="semaine.html">Récap de la semaine</a></span></footer>';
  }
  function fail(main, err) {
    main.innerHTML = '<p class="empty">Impossible de charger les données (' + esc(err.message) + '). Si le site vient d\'être installé, attendez la première édition de 8 h 30.</p>';
  }

  /* ---------- Page : édition ---------- */
  function renderEdition(ed, index) {
    var mast = document.getElementById('masthead');
    var main = document.getElementById('main');
    var p = ed.periode || {};
    mast.innerHTML = '<div class="wrap"><p class="kicker">N° ' + esc(ed.numero) + ' · ' + esc(cap(JOURS.format(d(ed.date)))) +
      (p.debut ? ' · ' + esc(COURT.format(d(p.debut))) + ' → ' + esc(COURT.format(d(p.fin))) : '') + '</p>' +
      '<h1>La Veille</h1><p class="subtitle">Cyber, IA, GitHub, self-hosted, tech et jeux vidéo — ce qui a bougé depuis hier</p>' +
      (ed.test ? '<p class="test-banner"><strong>Édition de test.</strong> ' + md(ed.note_test || 'Vraies infos, publiées pour vérifier le site.') + '</p>' : '') + '</div>';
    document.title = 'La Veille — ' + JOURS.format(d(ed.date));

    var rubs = ed.rubriques || {};
    var order = RUBS.filter(function (r) {
      if (!isShown(r.id)) return false;
      if (r.id === 'outil') return !!ed.outil;
      if (r.id === 'chiffre') return !!ed.chiffre;
      return (rubs[r.id] || []).length > 0 || (ed.vides || []).indexOf(r.id) !== -1;
    });

    // TL;DR
    var tl = (ed.tldr || []).filter(function (t) { return !t.rubrique || isShown(t.rubrique) || t.rubrique === 'une'; });
    var tldr = '<section class="box tldr"><div class="bar">tl;dr.txt</div><div class="box-body"><h2>TL;DR</h2><ul>' +
      tl.map(function (t) { return '<li>' + md(t.texte || t) + (t.rubrique && RUB[t.rubrique] ? '<span class="tag">' + esc(RUB[t.rubrique].court) + '</span>' : '') + '</li>'; }).join('') +
      '</ul></div></section>';
    // Sommaire
    var n = 1;
    var toc = '<nav class="box toc" aria-label="Sommaire"><div class="bar">sommaire/</div><div class="box-body"><h2>Sommaire</h2><ol>' +
      '<li><a href="#une"><span class="n">' + String(n++).padStart(2, '0') + '</span>À la une</a></li>' +
      order.map(function (r) {
        var c = r.id === 'outil' || r.id === 'chiffre' ? '' : '<span class="c">' + (rubs[r.id] || []).length + '</span>';
        return '<li><a href="#r-' + r.id + '"><span class="n">' + String(n++).padStart(2, '0') + '</span>' + esc(r.titre) + c + '</a></li>';
      }).join('') + '</ol></div></nav>';

    // Compteurs de criticité
    var cnt = { critique: 0, elevee: 0, surveiller: 0 }, total = 0;
    var all = [ed.une].concat.apply([ed.une], order.map(function (r) { return rubs[r.id] || []; })).filter(Boolean);
    var seen = {};
    all.forEach(function (it) { if (seen[it.id]) return; seen[it.id] = 1; total++; if (cnt[it.criticite] != null) cnt[it.criticite]++; });
    var mins = Math.max(3, Math.round(total * 0.9));
    var stats = '<section class="stats" aria-label="Chiffres de l\'édition">' +
      '<div class="stat critique"><b>' + cnt.critique + '</b><span>critique' + (cnt.critique > 1 ? 's' : '') + '</span></div>' +
      '<div class="stat elevee"><b>' + cnt.elevee + '</b><span>élevée' + (cnt.elevee > 1 ? 's' : '') + '</span></div>' +
      '<div class="stat surveiller"><b>' + cnt.surveiller + '</b><span>à surveiller</span></div>' +
      '<div class="stat"><b>' + total + '</b><span>sujets</span></div>' +
      '<div class="stat"><b>≈ ' + mins + ' min</b><span>de lecture</span></div></section>';

    // À la une
    var u = ed.une;
    var une = u ? '<article class="une" id="une"' + (u.criticite ? ' data-sev="' + esc(u.criticite) + '"' : '') + '><div class="bar">00 · à_la_une.md</div><div class="une-grid"><div class="une-text">' +
      '<div class="meta">' + sevBadge(u.criticite) + (u.rubrique && RUB[u.rubrique] ? '<span class="badge info">' + esc(RUB[u.rubrique].titre) + '</span>' : '') + (u.tags || []).map(function (t) { return '<span class="badge">' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<h2>' + md(u.titre) + '</h2>' + (u.chapo ? '<p class="chapo">' + md(u.chapo) + '</p>' : '') +
      '<div class="text">' + paras(u.texte) + '</div>' +
      (u.pourquoi ? '<p class="why"><b>Pourquoi ça compte —</b> ' + md(u.pourquoi) + '</p>' : '') +
      (u.action ? '<p class="why"><b>À faire —</b> ' + md(u.action) + '</p>' : '') +
      source(u) + '</div>' + image(u) + '</div></article>' : '';

    // Rubriques
    var num = 2;
    var body = order.map(function (r) {
      var head = '<h2 class="rub-title"><span class="num">' + String(num++).padStart(2, '0') + '</span>' + esc(r.titre);
      if (r.id === 'chiffre') {
        var c = ed.chiffre;
        return '<section class="rubrique" id="r-chiffre">' + head + '</h2><div class="box chiffre"><div class="bar">chiffre.txt</div><div class="box-body"><div class="big">' + esc(c.valeur) + '</div><p>' + md(c.legende) + '</p>' + source(c) + '</div></div></section>';
      }
      if (r.id === 'outil') {
        var o = ed.outil;
        return '<section class="rubrique" id="r-outil">' + head + '</h2><div class="box outil"><div class="bar">outil.sh</div><div class="box-body" style="display:flex;flex-direction:column;gap:10px"><h3 style="margin:0;font-family:var(--font-head);font-size:22px">' + esc(o.nom) + '</h3>' +
          (o.github ? ghLine(o.github) : '') + '<p style="margin:0">' + md(o.description) + '</p>' + (o.commande ? '<pre><code>' + esc(o.commande) + '</code></pre>' : '') +
          (o.astuce ? '<p style="margin:0">' + md(o.astuce) + '</p>' : '') + (o.lien ? '<p class="src"><a href="' + url(o.lien) + '" target="_blank" rel="noopener">Voir le projet ↗</a></p>' : '') + '</div></div></section>';
      }
      var items = rubs[r.id] || [];
      return '<section class="rubrique" id="r-' + r.id + '">' + head + '<span class="count">' + items.length + ' sujet' + (items.length > 1 ? 's' : '') + '</span></h2>' +
        (items.length ? '<div class="cards">' + items.map(function (it, i) { return card(it, r.id, i); }).join('') + '</div>' : '<p class="empty">Rien de fiable dans cette rubrique sur la période.</p>') + '</section>';
    }).join('');

    // Navigation entre éditions
    var nav = '';
    if (index && index.editions) {
      var dates = index.editions.map(function (e) { return e.date; });
      var i = dates.indexOf(ed.date);
      var prev = i >= 0 ? index.editions[i + 1] : null, next = i > 0 ? index.editions[i - 1] : null;
      nav = '<nav class="edition-nav" aria-label="Autres éditions">' +
        (prev ? '<a href="index.html?d=' + prev.date + '">← ' + esc(JM.format(d(prev.date))) + '</a>' : '') +
        (next ? '<a href="index.html?d=' + next.date + '">' + esc(JM.format(d(next.date))) + ' →</a>' : '') +
        '<a href="archives.html">Toutes les éditions</a></nav>';
    }

    main.innerHTML = '<div class="intro-grid">' + tldr + toc + '</div>' + stats + une + body + nav + footer(ed);
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }

  function pageEdition() {
    var main = document.getElementById('main');
    var idx = null, ed = null;
    function draw() { if (ed) renderEdition(ed, idx); }
    document.getElementById('toolbar').innerHTML = toolbar('edition');
    bindToolbar(draw);
    getJSON('data/index.json').then(function (index) {
      idx = index;
      var date = qs('d') || (index.editions[0] && index.editions[0].date);
      if (!date) throw new Error('aucune édition');
      return getJSON('data/editions/' + encodeURIComponent(date) + '.json');
    }).then(function (e) { ed = e; draw(); }).catch(function (err) { fail(main, err); });
  }

  /* ---------- Page : archives ---------- */
  function pageArchives() {
    var main = document.getElementById('main');
    var idx = null;
    var state = { rub: qs('r') || '', q: '' };
    function draw() {
      if (!idx) return;
      var list = idx.editions || [];
      var q = state.q.trim().toLowerCase();
      var groups = {};
      list.forEach(function (e) {
        var lines = [];
        RUBS.forEach(function (r) {
          if (!isShown(r.id)) return;
          if (state.rub && state.rub !== r.id) return;
          (e.rubriques && e.rubriques[r.id] || []).forEach(function (it) {
            if (q && (it.titre || '').toLowerCase().indexOf(q) === -1) return;
            lines.push('<li><span class="rlabel">' + esc(r.court) + '</span><a href="index.html?d=' + e.date + '#' + encodeURIComponent(it.id) + '">' + md(it.titre) + '</a></li>');
          });
        });
        var uneMatch = !state.rub && (!q || (e.titre_une || '').toLowerCase().indexOf(q) !== -1);
        if (!lines.length && !uneMatch) return;
        var m = cap(MOIS.format(d(e.date)));
        (groups[m] = groups[m] || []).push('<div class="day"><div class="day-head"><a href="index.html?d=' + e.date + '">' + esc(cap(JOURS.format(d(e.date)))) + '</a><span class="badge">N° ' + esc(e.numero) + '</span>' + (e.test ? '<span class="badge">test</span>' : '') + '</div>' +
          (e.titre_une ? '<div><strong>À la une :</strong> <a href="index.html?d=' + e.date + '#une">' + md(e.titre_une) + '</a></div>' : '') +
          (lines.length ? '<ul>' + lines.join('') + '</ul>' : '') + '</div>');
      });
      var opts = '<option value="">Toutes les rubriques</option>' + RUBS.filter(function (r) { return isShown(r.id); }).map(function (r) {
        return '<option value="' + r.id + '"' + (state.rub === r.id ? ' selected' : '') + '>' + esc(r.titre) + '</option>';
      }).join('');
      var res = Object.keys(groups).map(function (m) { return '<section class="month"><h2>' + esc(m) + '</h2>' + groups[m].join('') + '</section>'; }).join('');
      var recaps = (idx.recaps || []).map(function (r) { return '<a href="semaine.html?s=' + esc(r.semaine) + '">Semaine ' + esc(r.semaine.split('-W')[1]) + ' · ' + esc(JM.format(d(r.debut))) + ' → ' + esc(JM.format(d(r.fin))) + '</a>'; }).join('');
      main.innerHTML =
        '<div class="filters"><label class="sr" for="f-q">Rechercher</label><input id="f-q" type="search" placeholder="Rechercher un titre (ex. Portainer, CVE, GTA)…" value="' + esc(state.q) + '">' +
        '<label class="sr" for="f-r">Rubrique</label><select id="f-r">' + opts + '</select></div>' +
        (recaps ? '<section class="rubrique"><h2 class="rub-title"><span class="num">#</span>Récaps de la semaine</h2><div class="recap-list">' + recaps + '</div></section>' : '') +
        (res || '<p class="empty">Aucune édition ne correspond.</p>') +
        '<p class="empty" style="font-size:13px">Les éditions sont conservées un an.</p>' + footer(null);
      var inp = document.getElementById('f-q');
      inp.addEventListener('input', function () { state.q = inp.value; var pos = inp.selectionStart; draw(); var n = document.getElementById('f-q'); n.focus(); n.setSelectionRange(pos, pos); });
      document.getElementById('f-r').addEventListener('change', function (e) { state.rub = e.target.value; draw(); });
    }
    document.getElementById('toolbar').innerHTML = toolbar('archives');
    bindToolbar(draw);
    document.getElementById('masthead').innerHTML = '<div class="wrap"><p class="kicker">Toutes les éditions</p><h1>Archives</h1><p class="subtitle">Retrouve un sujet par jour ou par rubrique</p></div>';
    getJSON('data/index.json').then(function (i) { idx = i; draw(); }).catch(function (err) { fail(main, err); });
  }

  /* ---------- Page : récap de la semaine ---------- */
  function pageSemaine() {
    var main = document.getElementById('main');
    var idx = null, rc = null;
    function draw() {
      if (!rc) return;
      var mast = document.getElementById('masthead');
      mast.innerHTML = '<div class="wrap"><p class="kicker">Semaine ' + esc(rc.semaine.split('-W')[1]) + ' · du ' + esc(JOURS.format(d(rc.debut))) + ' au ' + esc(JOURS.format(d(rc.fin))) + '</p><h1>Le récap</h1><p class="subtitle">Ce qu\'il fallait retenir de la semaine</p>' +
        (rc.test ? '<p class="test-banner"><strong>Récap de test.</strong> ' + md(rc.note_test || '') + '</p>' : '') + '</div>';
      var list = (idx && idx.recaps || []).map(function (r) {
        return '<a href="semaine.html?s=' + esc(r.semaine) + '"' + (r.semaine === rc.semaine ? ' aria-current="true"' : '') + '>S' + esc(r.semaine.split('-W')[1]) + ' · ' + esc(JM.format(d(r.debut))) + '</a>';
      }).join('');
      var top = (rc.top || []).filter(function (t) { return !t.rubrique || isShown(t.rubrique); });
      var html = (list ? '<nav class="recap-list" aria-label="Autres semaines">' + list + '</nav>' : '') +
        (rc.intro ? '<section class="box tldr"><div class="bar">semaine.txt</div><div class="box-body"><h2>La semaine en bref</h2><p style="margin:0">' + md(rc.intro) + '</p></div></section>' : '') +
        (top.length ? '<section class="rubrique"><h2 class="rub-title"><span class="num">01</span>Le top de la semaine</h2><div class="cards">' + top.map(function (t, i) {
          return '<article class="card"' + (t.criticite ? ' data-sev="' + esc(t.criticite) + '"' : '') + '><div class="bar">top_' + (i + 1) + '.md</div><div class="card-body"><div class="meta">' + sevBadge(t.criticite) + (t.rubrique && RUB[t.rubrique] ? '<span class="badge info">' + esc(RUB[t.rubrique].court) + '</span>' : '') + '<span class="badge">' + esc(JM.format(d(t.date))) + '</span></div>' +
            '<h3>' + md(t.titre) + '</h3><p>' + md(t.resume) + '</p>' + (t.ref ? '<p class="src"><a href="index.html?d=' + esc(t.ref.date) + '#' + encodeURIComponent(t.ref.id) + '">Lire dans l\'édition du ' + esc(JM.format(d(t.ref.date))) + ' →</a></p>' : source(t)) + '</div></article>';
        }).join('') + '</div></section>' : '');
      var num = 2;
      html += RUBS.filter(function (r) { return isShown(r.id) && rc.rubriques && (rc.rubriques[r.id] || []).length; }).map(function (r) {
        return '<section class="rubrique" id="r-' + r.id + '"><h2 class="rub-title"><span class="num">' + String(num++).padStart(2, '0') + '</span>' + esc(r.titre) + '</h2><div class="day"><ul>' +
          rc.rubriques[r.id].map(function (it) {
            return '<li class="recap-item"><span class="when">' + esc(JM.format(d(it.date))) + '</span><span><strong>' + md(it.titre) + '</strong>' + (it.resume ? ' — ' + md(it.resume) : '') + '</span>' +
              (it.ref ? '<a href="index.html?d=' + esc(it.ref.date) + '#' + encodeURIComponent(it.ref.id) + '" style="font-size:14px">Voir →</a>' : '') + '</li>';
          }).join('') + '</ul></div></section>';
      }).join('');
      if ((rc.chiffres || []).length) html += '<section class="rubrique"><h2 class="rub-title"><span class="num">' + String(num++).padStart(2, '0') + '</span>Les chiffres de la semaine</h2><div class="special">' + rc.chiffres.map(function (c) {
        return '<div class="box chiffre"><div class="box-body"><div class="big">' + esc(c.valeur) + '</div><p>' + md(c.legende) + '</p></div></div>';
      }).join('') + '</div></section>';
      if ((rc.a_suivre || []).length) html += '<section class="rubrique"><h2 class="rub-title"><span class="num">' + String(num++).padStart(2, '0') + '</span>À suivre la semaine prochaine</h2><div class="day"><ul>' + rc.a_suivre.map(function (s) { return '<li>' + md(s) + '</li>'; }).join('') + '</ul></div></section>';
      main.innerHTML = html + footer(rc);
    }
    document.getElementById('toolbar').innerHTML = toolbar('semaine');
    bindToolbar(draw);
    getJSON('data/index.json').then(function (i) {
      idx = i;
      var s = qs('s') || (i.recaps && i.recaps[0] && i.recaps[0].semaine);
      if (!s) { document.getElementById('masthead').innerHTML = '<div class="wrap"><h1>Le récap</h1></div>'; main.innerHTML = '<p class="empty">Le premier récap arrivera dimanche matin.</p>'; return null; }
      return getJSON('data/recaps/' + encodeURIComponent(s) + '.json');
    }).then(function (r) { if (r) { rc = r; draw(); } }).catch(function (err) { fail(main, err); });
  }

  /* ---------- Démarrage ---------- */
  applyPrefs();
  var page = document.body.getAttribute('data-page');
  if (page === 'archives') pageArchives();
  else if (page === 'semaine') pageSemaine();
  else pageEdition();
  if (window.matchMedia) {
    try {
      matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function (e) {
        var stored = null; try { stored = JSON.parse(localStorage.getItem(KEY) || '{}').mode; } catch (x) { }
        if (!stored) { prefs.mode = e.matches ? 'dark' : 'light'; applyPrefs(); }
      });
    } catch (e) { }
  }
})();
