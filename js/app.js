/* Deckers Helper: browser UI. Renders state from DeckersLogic; all game rules live in logic.js/data.js. */
(function () {
  'use strict';
  var D = window.DeckersData, L = window.DeckersLogic;
  var KEY = 'deckers-helper-v2';
  var $app = document.getElementById('app');

  /* ---------- state ---------- */
  var game = null;          // game state (logic.js)
  var hist = [];            // undo stack of previous game states
  var ui = {
    draft: defaultDraft(),  // new-game form
    tab: 'actions',         // rules summary tab
    sheet: null,            // null | 'menu' | 'binder' | 'rules' | 'action'
    detail: null,           // action id shown in the action sheet
    binder: { ref: null, page: 1, zoom: false, refs: [] },
    theme: 'auto',
    view: 'home',           // 'home' | 'new' | 'game' | 'log' | 'forget' | 'icons'
    logForm: null           // draft of a game being logged by hand
  };
  var LOGKEY = 'deckers-log-v1';
  var gameLog = [];
  try { gameLog = JSON.parse(localStorage.getItem(LOGKEY) || '[]'); } catch (e) { gameLog = []; }
  function saveLog() { try { localStorage.setItem(LOGKEY, JSON.stringify(gameLog)); } catch (e) {} }

  function defaultDraft() {
    var smc = D.SMCS[0];
    return { smcId: smc.id, deckerIds: [], upgrade: null, firstGame: true };
  }

  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved) { game = saved.game || null; hist = saved.hist || []; ui.theme = saved.theme || 'auto'; }
    if (game && game.v !== 4) { game = null; hist = []; }
  } catch (e) { /* ignore broken storage */ }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify({ game: game, hist: hist.slice(-60), theme: ui.theme })); } catch (e) {}
  }

  function dispatch(action) {
    var next = L.reduce(game, action);
    if (JSON.stringify(next) === JSON.stringify(game)) return;
    hist.push(game);
    game = next;
    if (game.phase === 'over' && !game.logged) {
      game.logged = true;
      gameLog.unshift(entryFromGame(game)); saveLog();
    }
    save(); render();
    if (action.type === 'next' || action.type === 'pickDecker') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function entryFromGame(g) {
    return { date: new Date().toISOString().slice(0, 10), smcId: g.config.smcId, upgrade: g.config.upgrade, deckerIds: g.deckers.map(function (d) { return d.id; }),
      result: g.outcome === 'won' ? 'won' : 'lost', cycles: g.results.slice(), notes: '', auto: true };
  }

  /* ---------- helpers ---------- */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function img(path, cls, alt) { return '<img src="' + path + '" class="' + (cls || '') + '" alt="' + esc(alt || '') + '" loading="lazy">'; }
  function deckerImg(id) { return 'assets/deckers/' + id + '.png'; }
  function smcImg(id) { return 'assets/smc/' + id + '.png'; }
  function q(refs, label) {
    return '<button class="q" data-act="ref" data-refs="' + refs.join(',') + '" aria-label="Open the rulebook: ' + esc(label || '') + '">?</button>';
  }
  function levelName(id) { return D.LEVELS.filter(function (l) { return l.id === id; })[0].name; }
  function sparkWord(n, color) { return plural(n, color + ' Spark', color + ' Sparks'); }
  function starsHtml(n, plus) {
    return '\u2605'.repeat(n) + (plus ? '<span class="plus">' + '\u2605'.repeat(plus) + '</span>' : '') + '<span class="dim">' + '\u2605'.repeat(Math.max(0, 4 - n)) + '</span>';
  }
  // Spawn hex like on the SMC card: number of Sparks and their colour.
  function spawnHex(level, n, color) {
    return '<span class="hexn ' + level + '">' + (n ? '<b>' + n + '</b><i class="spk ' + color + '"></i>' : '\u2013') + '</span>';
  }
  // Sparks per Spawn step for each security level of a config (draft or game).
  function spawnTable(cfg) {
    var smc = L.smcById(cfg.smcId), up = L.upgradeById(cfg.upgrade);
    return [0, 1, 2].map(function (i) {
      var n = smc.spawn[i] + (up && i === 0 ? up.copperExtra : 0), c = up && i === 2 ? 'white' : smc.sparks[i];
      return { level: ['copper', 'silver', 'gold'][i], n: n, color: c, cycles: smc.cycles[i] + (up && i === 2 ? 1 : 0) };
    });
  }

  /* ---------- top-level render ---------- */
  function render() {
    document.documentElement.dataset.theme = ui.theme;
    if (ui.view === 'game' && !game) ui.view = 'home';
    var html = ui.view === 'game' ? gameView() : ui.view === 'new' ? newGameView() : ui.view === 'log' ? logView() : ui.view === 'forget' ? forgetView() : ui.view === 'icons' ? iconsView() : homeView();
    html += sheetView();
    $app.innerHTML = html;
  }

  /* ======================================================================
     New game: choose SMC, crew and cycles
     ====================================================================== */
  /* ======================================================================
     Home: New game, Continue, Log a game, Manual, Easy-to-forget rules
     ====================================================================== */
  function homeView() {
    var h = '<div class="home"><div class="home-hero" role="img" aria-label="Deckers cover art"></div><div class="home-body">';
    h += '<h1 class="home-title">DECKERS</h1><p class="home-tag">Game helper · setup, turn tracker and rules</p><div class="home-grid">';
    var card = function (act, icon, title, sub, cls, dis) {
      return '<button class="home-card ' + (cls || '') + '" data-act="' + act + '"' + (dis ? ' disabled' : '') + '><span class="hc-ic">' + icon + '</span><span class="hc-tx"><b>' + title + '</b><span>' + sub + '</span></span><span class="hc-go">›</span></button>';
    };
    h += card('goNew', '✦', 'New game', 'Choose SMC, upgrade and Deckers, then set up and play', 'primary');
    var cont = 'No saved game yet';
    if (game) {
      var smc = L.smcById(game.config.smcId);
      cont = game.phase === 'over' ? 'Last game vs ' + smc.name + ' is over' : 'vs ' + smc.name + (game.config.upgrade ? ' ' + game.config.upgrade : '') + ' · ' + (game.phase === 'setup' ? 'setting up' : levelName(L.level(game)) + ' cycle, ' + (D.PHASES.filter(function (p) { return p.id === game.phase; })[0] || {}).name + ' phase');
    }
    h += card('goGame', '▶', 'Continue game', esc(cont), 'cont', !game || game.phase === 'over');
    h += card('goLog', '☰', 'Log a game', gameLog.length ? plural(gameLog.length, 'game', 'games') + ' logged · ' + gameLog.filter(function (e) { return e.result === 'won'; }).length + ' won' : 'Date, SMC, Deckers and result', 'log');
    h += card('binderFree', '\u{1F4D6}', 'Manual', 'The rulebook, page by page', 'manual');
    h += card('goForget', '!', 'Easy-to-forget rules', 'The rules players miss most often', 'hforget');
    h += card('goIcons', '<img src="assets/icons/symbols/command-any.svg" alt="">', 'Icon legend', 'Every symbol in the game: tap one to see what it means', 'hicons');
    h += '</div><p class="home-foot">Unofficial fan-made helper. Deckers and its rulebook art belong to their publisher and designer. Your games are saved in this browser only.</p>';
    return h + '</div></div>';
  }

  function subHeader(title) {
    return '<header class="topbar"><button class="btn ghost sm top-rules" data-act="goHome">‹ Home</button><div class="wordmark">' + esc(title) + '</div><div class="spacer"></div>' +
      '<button class="icon-btn" data-act="menu" aria-label="Menu">☰</button></header>';
  }

  function forgetView() {
    var h = subHeader('EASY TO FORGET') + '<main class="page">';
    h += '<p class="page-lead">The rules players miss most often, from the rulebook’s reminders, the designer’s rules teach and real plays. Tap ? to see the rule in the manual.</p>';
    D.FORGET.forEach(function (g) {
      h += '<h2 class="page-h">' + esc(g.group) + '</h2><div class="forget-list">';
      g.items.forEach(function (x) {
        h += '<div class="forget"><div><b>' + esc(x.t) + '</b><p>' + esc(x.d) + '</p></div>' + q([x.ref], x.t) + '</div>';
      });
      h += '</div>';
    });
    return h + '</main>';
  }

  /* ---------- icon legend: every symbol, tap for its meaning ---------- */
  function iconsView() {
    var I = window.DeckersIcons, h = subHeader('ICON LEGEND') + '<main class="page">';
    h += '<p class="page-lead">Every symbol used in Deckers, taken from the rulebook and the cards. Tap one to see what it means.</p>';
    I.cats.forEach(function (c) {
      h += '<h2 class="page-h">' + esc(c) + '</h2><div class="legend-grid">';
      I.icons.filter(function (x) { return x.category === c; }).forEach(function (x) {
        h += '<button class="legend-item" data-act="legend" data-id="' + x.id + '"><span class="lg-img"><img src="assets/icons/' + x.file + '" alt="" loading="lazy"></span><span class="lg-nm">' + esc(x.name) + '</span></button>';
      });
      h += '</div>';
    });
    return h + '</main>';
  }
  function legendSheet() {
    var x = window.DeckersIcons.icons.filter(function (i) { return i.id === ui.legend; })[0];
    if (!x) return '';
    var pg = parseInt(String(x.page).replace(/[^0-9]+/, ' '), 10);
    return '<div class="scrim" data-act="closeSheet"><div class="sheet icon-sheet" data-stop="1" role="dialog" aria-modal="true"><div class="panel-head"><span class="lg-big"><img src="assets/icons/' + x.file + '" alt=""></span>' +
      esc(x.name) + '<button class="icon-btn" data-act="closeSheet" aria-label="Close" style="margin-left:auto">✕</button></div><div class="panel-body"><p>' + esc(x.meaning) + '</p>' +
      '<p class="lg-src">' + esc(x.category) + ' · rulebook ' + esc(x.page) + '</p></div>' +
      '<div class="sheet-foot"><button class="btn ghost" data-act="closeSheet">Close</button>' + (pg ? '<button class="btn amber" data-act="pageAt" data-p="' + pg + '">Rulebook p. ' + pg + '</button>' : '') + '</div></div></div>';
  }

  function logView() {
    var h = subHeader('GAME LOG') + '<main class="page">';
    var won = gameLog.filter(function (e) { return e.result === 'won'; }).length;
    h += '<div class="log-stats"><div><b>' + gameLog.length + '</b><span>played</span></div><div><b>' + won + '</b><span>won</span></div><div><b>' + (gameLog.length - won) + '</b><span>lost</span></div></div>';
    if (!ui.logForm) h += '<button class="btn amber block big" data-act="logNew">Log a game</button>';
    else h += logForm();
    h += '<p class="page-lead">Games you finish in the tracker are logged automatically.</p>';
    if (!gameLog.length) h += '<p class="dim">No games logged yet.</p>';
    gameLog.forEach(function (e, i) {
      var smc = L.smcById(e.smcId);
      h += '<div class="log-row ' + e.result + '">' + img(smcImg(smc.id), 'log-smc', smc.name) + '<div class="log-main"><b>' + esc(smc.name) + (e.upgrade ? ' ' + e.upgrade : '') + '</b><span class="small dim">' + esc(e.date) + ' · ' +
        e.deckerIds.map(function (id) { return L.deckerById(id).name; }).join(', ') + '</span>' +
        (e.cycles && e.cycles.length ? '<span class="log-cyc">' + e.cycles.map(function (r) { return '<i class="' + (r || '') + '"></i>'; }).join('') + '</span>' : '') +
        (e.notes ? '<span class="small">' + esc(e.notes) + '</span>' : '') + '</div><span class="log-res">' + (e.result === 'won' ? 'Won' : 'Lost') + '</span>' +
        '<button class="icon-btn small-x" data-act="logDel" data-i="' + i + '" aria-label="Delete this entry">✕</button></div>';
    });
    return h + '</main>';
  }

  function logForm() {
    var f = ui.logForm;
    var h = '<section class="panel"><div class="panel-head">Log a game</div><div class="panel-body log-form">';
    h += '<label class="rl">Date</label><input type="date" class="inp" data-field="date" value="' + esc(f.date) + '">';
    h += '<label class="rl">SMC</label><div class="chipset">' + D.SMCS.map(function (x) { return '<button class="chip' + (f.smcId === x.id ? ' on' : '') + '" data-act="logSet" data-k="smcId" data-v="' + x.id + '">' + x.name + '</button>'; }).join('') + '</div>';
    h += '<label class="rl">Upgrade</label><div class="chipset">' + [['', 'None'], ['2.0', '2.0'], ['2.1', '2.1']].map(function (u) { return '<button class="chip' + ((f.upgrade || '') === u[0] ? ' on' : '') + '" data-act="logSet" data-k="upgrade" data-v="' + u[0] + '">' + u[1] + '</button>'; }).join('') + '</div>';
    h += '<label class="rl">Deckers</label><div class="chipset">' + D.DECKERS.map(function (x) { return '<button class="chip' + (f.deckerIds.indexOf(x.id) >= 0 ? ' on' : '') + '" data-act="logDecker" data-v="' + x.id + '">' + x.name + '</button>'; }).join('') + '</div>';
    h += '<label class="rl">Result</label><div class="chipset">' + [['won', 'Won'], ['lost', 'Lost']].map(function (r) { return '<button class="chip' + (f.result === r[0] ? ' on' : '') + '" data-act="logSet" data-k="result" data-v="' + r[0] + '">' + r[1] + '</button>'; }).join('') + '</div>';
    h += '<label class="rl">Notes</label><textarea class="inp" data-field="notes" rows="2" placeholder="Optional">' + esc(f.notes) + '</textarea>';
    h += '<div class="row"><button class="btn ghost" data-act="logCancel">Cancel</button><button class="btn amber" data-act="logSave"' + (f.deckerIds.length ? '' : ' disabled') + '>Save</button></div>';
    return h + '</div></section>';
  }

  function newGameView() {
    var d = ui.draft, smc = L.smcById(d.smcId);
    var h = '<div class="setup"><div class="hero" role="img" aria-label="Deckers cover art"></div><div class="setup-form"><button class="btn ghost sm back-home" data-act="goHome">\u2039 Home</button>';
    h += '<h1>DECKERS</h1><p class="tag">Game helper</p>';

    // SMC
    var up = L.upgradeById(d.upgrade);
    h += '<section class="panel"><div class="panel-head">Choose the SMC' + q(['su1c', 'smcs'], 'SMC') + '</div><div class="panel-body"><div class="smc-grid">';
    D.SMCS.forEach(function (s) {
      h += '<button class="smc-tile' + (s.id === d.smcId ? ' on' : '') + '" data-act="draftSmc" data-id="' + s.id + '">' +
        img(smcImg(s.id), '', s.name) + '<div class="nm">' + s.name + '</div><div class="stars">' + starsHtml(s.stars) + '</div></button>';
    });
    h += '</div>';
    h += '<div class="smc-card"><div class="smc-card-row"><span class="rl">Cycles &amp; spawn</span><div class="hexes">' + spawnTable(d).map(function (t) {
      return '<div class="lvl"><span class="lvl-n ' + t.level + '">' + t.cycles + '\u00d7</span>' + spawnHex(t.level, t.n, t.color) + '</div>';
    }).join('') + '</div></div>';
    h += '<div class="smc-card-row"><span class="rl">Setup</span><ul>' + smc.setup.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<div class="smc-card-row"><span class="rl">Special rules</span><ul>' + smc.rules.map(function (r) { return '<li><b>' + esc(r.when) + ':</b> ' + esc(r.text) + '</li>'; }).join('') + '</ul></div></div>';
    if (smc.id === 'alpha-moby') h += '<p class="note"><b>First game?</b> Alpha-Moby is the recommended SMC.</p>';
    h += '</div></section>';

    // Upgrade
    h += '<section class="panel"><div class="panel-head">Upgrade the SMC?' + q(['smcs'], 'Upgraded SMC') + '</div><div class="panel-body">';
    h += '<div class="seg wide">' + [[null, 'No upgrade'], ['2.0', 'Upgrade 2.0 \u2605'], ['2.1', 'Upgrade 2.1 \u2605\u2605']].map(function (o) {
      return '<button data-act="draftUpgrade" data-v="' + (o[0] || '') + '" class="' + (d.upgrade === o[0] ? 'on' : '') + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    if (up) {
      h += '<ul class="up-list"><li>Adds a final <b>Mother\u2019s Ghost</b> Gold cycle: its GOAL wins the game, and it can end early.</li>' +
        '<li>Spawn step: roll the server die <b>once</b>; every Spark that turn goes to that server.</li>' +
        (up.copperExtra ? '<li>Copper cycles: spawn <b>1 extra</b> Spark.</li>' : '') +
        '<li>Gold cycles: every black Spark spawned is <b>white</b> instead.</li></ul>';
    } else h += '<p class="muted small">Upgrade cards make any SMC harder and add a final Mother\u2019s Ghost cycle.</p>';
    h += '</div></section>';

    // Crew
    h += '<section class="panel"><div class="panel-head">Choose your Deckers<span class="sub">' + d.deckerIds.length + ' of 4 · one per colour</span>' + q(['su4a', 'deckers'], 'Deckers') + '</div><div class="panel-body"><div class="decker-grid">';
    Object.keys(D.COLORS).forEach(function (c) {
      h += '<div class="decker-col">';
      D.DECKERS.filter(function (x) { return x.color === c; }).forEach(function (x) {
        var on = d.deckerIds.indexOf(x.id) >= 0;
        var off = !on && (d.deckerIds.length >= 4 && !d.deckerIds.some(function (id) { return L.deckerById(id).color === c; }));
        h += '<button class="decker-tile' + (on ? ' on' : '') + (off ? ' off' : '') + '" style="--tint:var(--' + c + '-t)" data-act="draftDecker" data-id="' + x.id + '">' +
          img(deckerImg(x.id), '', x.name) + '<div class="nm">' + x.name + '</div><div class="sd">' + x.side + '</div></button>';
      });
      h += '</div>';
    });
    h += '</div><p class="note"><b>First game?</b> Pick Primary Deckers only, and leave out purple.</p></div></section>';

    var ok = d.deckerIds.length >= 1;
    h += '<button class="btn amber block big" data-act="startGame"' + (ok ? '' : ' disabled') + '>' + (ok ? 'Set up the table' : 'Choose at least 1 Decker') + '</button>';
    h += '</div></div>';
    return h;
  }

  /* ======================================================================
     Game view: status track, step card, rules summary, bottom bar
     ====================================================================== */
  function gameView() {
    var smc = L.smcById(game.config.smcId);
    var h = '<header class="topbar">';
    h += '<div class="smc-badge">' + img(smcImg(smc.id), '', smc.name) + '<div><div class="wordmark">DECKERS</div><div class="small dim">vs ' + smc.name + (game.config.upgrade ? ' ' + game.config.upgrade : '') + '</div></div></div>';
    h += '<div class="spacer"></div>';
    h += '<button class="btn ghost sm top-rules" data-act="rules">Rules</button>';
    h += '<button class="icon-btn" data-act="menu" aria-label="Menu">☰</button>';
    h += '</header>';
    if (game.phase !== 'setup') h += flowMap();

    h += '<main class="board2' + (game.phase === 'setup' ? ' setup' : '') + '">';
    h += '<aside class="status">' + statusCard() + '</aside>';
    h += '<section class="phase-col">' + phaseView() + '</section>';
    h += '</main>';

    var block = L.blocker(game);
    h += '<footer class="bar"><button class="btn ghost" data-act="undo"' + (hist.length ? '' : ' disabled') + '>Undo</button>' +
      '<button class="btn ghost" data-act="binder">Rulebook</button>' +
      '<button class="btn amber primary' + (block ? ' waiting' : '') + '" data-act="next"' + (block || game.phase === 'over' ? ' disabled' : '') + '>' + esc(block || nextLabel()) + '</button></footer>';
    return h;
  }

  /* Left column: where you are (cycle, crew, progress) */
  function statusCard() {
    var smc = L.smcById(game.config.smcId), up = L.upgradeById(game.config.upgrade);
    var list = L.steps(game), done = (game.checked || []).length;
    if (!list.length) list = [0];
    var h = '<div class="panel stat">';
    if (game.phase === 'setup') {
      h += '<div class="stat-big">SETUP</div><div class="small dim">' + smc.name + (up ? ' ' + up.id : '') + ' · ' + plural(game.deckers.length, 'Decker', 'Deckers') + '</div>';
    } else {
      h += '<div class="stat-top"><div class="stat-big">' + levelName(L.level(game)).toUpperCase() + '</div><span class="small dim">cycle ' + (game.cycleIdx + 1) + ' of ' + game.cycles.length + '</span>' + q(['seq'], 'Sequence of play') + '</div>';
      h += '<div class="cdots">' + game.cycles.map(function (lv, i) {
        return '<span class="cdot ' + lv + (i === game.cycleIdx ? ' current' : '') + (game.results[i] ? ' ' + game.results[i] : '') + '" title="' + levelName(lv) + '"></span>';
      }).join('') + '</div>';
      var k = L.sparksToSpawn(game);
      h += '<div class="stat-line">' + spawnHex(L.isGhostCycle(game) ? 'gold' : L.level(game), k.base, k.color) + '<span>Sparks spawned per turn this cycle</span></div>';
    }
    if (L.isGhostCycle(game) && game.phase !== 'setup' && game.phase !== 'over') h += ghostHp();
    if (game.phase !== 'setup') h += crew();
    if (!(game.phase === 'command' && game.choosingNext)) {
      h += '<div class="prog"><i style="width:' + Math.round(100 * done / list.length) + '%"></i></div><div class="small dim">' + done + ' of ' + list.length + ' steps done ' + (game.phase === 'command' ? 'this turn' : 'this phase') + '</div>';
    }
    return h + '</div>';
  }

  /* Mother's Ghost health (Tempest): 4 x Deckers, Infect changes it by the difference */
  function ghostHp() {
    var hp = game.ghostHp == null ? 4 * game.deckers.length : game.ghostHp;
    var h = '<div class="ghost-hp"><div class="gh-top"><span class="rl">Mother\u2019s Ghost health</span>' + q(['objectives'], 'Mother\u2019s Ghost') + '</div>' +
      '<div class="gh-row"><button class="btn ghost sm" data-act="hp" data-d="-1" aria-label="Lower health">\u2212</button><span class="gh-n">' + hp + '</span>' +
      '<button class="btn ghost sm" data-act="hp" data-d="1" aria-label="Raise health">+</button></div>' +
      '<div class="small dim">Tempest card. Starts at ' + (4 * game.deckers.length) + '. Infect won: lower it by the difference. Lost: raise it by the difference.</div>';
    if (hp === 0) h += '<button class="btn amber block" data-act="earlyWin">Health 0: early termination, we win</button>';
    return h + '</div>';
  }

  /* Right column: the phase, its steps as tick cards */
  function phaseView() {
    var P = D.PHASES.filter(function (p) { return p.id === game.phase; })[0];
    if (!P) return '<div class="ph-head"><div><div class="ph-title">GAME OVER</div></div></div>';
    var h = '<div class="ph-head"><div><div class="ph-title">' + (P.n ? P.n + ' · ' : '') + P.name.toUpperCase() + (P.n ? ' PHASE' : '') + '</div><div class="ph-blurb">' + esc(P.blurb) + '</div></div>' + q([P.ref], P.name) + '</div>';
    if (game.phase === 'command') {
      if (game.choosingNext) {
        return h + '<div class="scard now"><div class="shead static"><span class="ttl">Who takes the next turn?</span></div><div class="sbody"><p>Any Decker with turns left, including the one who just played.</p>' + crew() + '</div></div>';
      }
      var ad = L.deckerById(L.activeDecker(game).id);
      h += '<div class="turn-banner" style="--tint:var(--' + ad.color + '-t)">' + img(deckerImg(ad.id), '', ad.name) + '<span><b>' + ad.name + '</b> · turn ' + L.turnNumber(game) + ' of 3</span></div>';
    }
    var checked = game.checked || [];
    if (checked.length < L.steps(game).length) h += '<button class="check-all" data-act="checkAll">\u2713 Mark all steps done</button>';
    L.steps(game).forEach(function (st, i) {
      var on = checked.indexOf(i) >= 0, now = !on && i === game.step;
      h += '<div class="scard' + (on ? ' done' : '') + (now ? ' now' : '') + '">' +
        '<div class="shead"><button class="scheck" data-act="toggleStep" data-i="' + i + '" aria-pressed="' + on + '"><span class="circ">' + (on ? '✓' : (st.k || i + 1)) + '</span>' +
        '<span class="lbl"><span class="tag">' + esc(st.who) + '</span><span class="ttl">' + esc(st.label) + '</span></span></button>' + q(st.refs, st.label) + '</div>';
      if (!on) h += '<div class="sbody">' + stepDetail(st) + '</div>';
      h += '</div>';
    });
    return h;
  }

  /* The Sequence of Play card as a live map: 1 Intel | 2 Command (3 turns per Decker, a-f) | 3 SMC (a-c) | 4 Refresh */
  function flowMap() {
    var curN = (D.PHASES.filter(function (p) { return p.id === game.phase; })[0] || { n: 9 }).n;
    var total = game.deckers.length * 3;
    var played = game.deckers.reduce(function (a, d) { return a + d.turns; }, 0);
    var seg = function (p, inner, cls) {
      var st = p.id === game.phase ? 'on' : (p.n < curN ? 'done' : '');
      return '<div class="fseg ' + st + ' ' + (cls || '') + '"><div class="fhd"><span class="fn">' + p.n + '</span>' + p.name + '</div>' + inner + '</div>';
    };
    var letters = function (phase) {
      var list = D.PHASE_STEPS[phase], here = game.phase === phase && !(phase === 'command' && game.choosingNext);
      return '<div class="fsteps">' + list.map(function (st, i) {
        var ok = here && (game.checked || []).indexOf(i) >= 0;
        var c = here ? (ok ? 'done' : i === game.step ? 'now' : '') : '';
        return '<span class="fstep ' + c + '"><b>' + (ok ? '✓' : st.k) + '</b><span>' + esc(st.short) + '</span></span>';
      }).join('') + '</div>';
    };
    var P = function (id) { return D.PHASES.filter(function (p) { return p.id === id; })[0]; };
    var turnTxt = game.phase === 'command'
      ? (game.choosingNext ? 'Turn ' + (played + 1) + ' of ' + total + ' · pick a Decker' : 'Turn ' + (played + 1) + ' of ' + total + ' · ' + L.deckerById(L.activeDecker(game).id).name + ' ' + L.turnNumber(game) + '/3')
      : '3 turns per Decker';
    var h = '<nav class="flow" aria-label="Sequence of play">';
    h += seg(P('intel'), '<div class="fsub">Objective, first player</div>');
    h += seg(P('command'), '<div class="fsub">' + esc(turnTxt) + '</div>' + letters('command'), 'wide');
    h += seg(P('smc'), '<div class="fsub">After every Decker\u2019s 3 turns</div>' + letters('smc'), 'mid');
    h += seg(P('refresh'), '<div class="fsub">' + (L.isLastCycle(game) ? 'Last cycle' : 'Then ' + levelName(game.cycles[game.cycleIdx + 1])) + '</div>');
    return h + '</nav>';
  }

  function nextLabel() {
    switch (game.phase) {
      case 'setup': return 'On to the first cycle';
      case 'intel': return 'On to the Command phase';
      case 'command':
        return L.withTurnsLeft(game).length === 1 && L.turnNumber(game) === 3 ? 'End turn · on to the SMC phase' : 'End turn';
      case 'smc':
        if (L.isLastCycle(game)) return 'Finish the game';
        return 'On to Refresh';
      case 'refresh': return 'Start the ' + levelName(game.cycles[game.cycleIdx + 1]) + ' cycle';
    }
    return 'Next';
  }

  function crew() {
    var h = '<div class="crew">';
    game.deckers.forEach(function (d, i) {
      var x = L.deckerById(d.id);
      var spent = d.turns >= 3;
      var cls = (i === game.active && !game.choosingNext && game.phase !== 'setup' ? ' active' : '') + (spent ? ' spent' : '') + (game.choosingNext && !spent ? ' pick' : '');
      h += '<button class="crew-card' + cls + '" style="--tint:var(--' + x.color + '-t)" data-act="pickDecker" data-i="' + i + '"' + (spent ? ' disabled' : '') + '>' +
        img(deckerImg(x.id), '', x.name) + '<span><span class="nm">' + x.name + '</span><span class="pips">' +
        [0, 1, 2].map(function (k) { return '<i class="pip' + (k < d.turns ? ' used' : '') + (k === d.turns && i === game.active && game.phase === 'command' && !game.choosingNext ? ' now' : '') + '"></i>'; }).join('') +
        '</span></span></button>';
    });
    return h + '</div>';
  }

  // Spark & Guardian checks from the reference card, shown where they happen.
  function watch(ids, lead) {
    var items = D.SMC_PIECES.filter(function (x) { return ids.indexOf(x.id) >= 0; });
    return '<div class="watch"><span class="rl">' + esc(lead || 'After each Spark, check') + '</span>' + items.map(function (x) {
      return '<div class="w"><b>' + (D.TERMS[x.id] ? termLink(x.id) : esc(x.title)) + '</b> ' + esc(x.text) + q([x.ref], x.title) + '</div>';
    }).join('') + '</div>';
  }

  // Rules for the current step, tailored to SMC / crew / cycle.
  function stepDetail(st) {
    var smc = L.smcById(game.config.smcId), cfg = game.config;
    var out = '<p>' + esc(st.hint) + '</p>';
    var add = function (txt, cls) { out += '<div class="note' + (cls ? ' ' + cls : '') + '">' + txt + '</div>'; };
    var smcRules = function (when) {
      smc.rules.filter(function (r) { return r.when === when; }).forEach(function (r) { add('<b>' + smc.name + ':</b> ' + esc(r.text)); });
    };
    var n = game.deckers.length;
    var names = game.deckers.map(function (d) { return L.deckerById(d.id); });

    switch (game.phase + '.' + st.id) {
      case 'setup.objectives': {
        var c = smc.cycles, up = L.upgradeById(cfg.upgrade);
        out = '<p>' + (up ? 'Set the 4 Mother\u2019s Ghost cards aside.' : 'Return the 4 Mother\u2019s Ghost cards to the box.') + ' Sort the rest into Copper, Silver and Gold and shuffle each, Goal side up.</p>';
        add('Draw <b>' + c[0] + ' Copper, ' + c[1] + ' Silver, ' + c[2] + ' Gold</b> (' + smc.name + ' card). Stack them Gold at the bottom, Silver in the middle, Copper on top. Place the deck next to the SMC card; don\u2019t do any SETUP yet.');
        if (up) add('<b>' + up.name + ':</b> put the ' + up.name + ' card next to ' + smc.name + ', then add <b>1 random Mother\u2019s Ghost card</b> under the objective deck. Its GOAL is the one that wins the game.');
        if (cfg.firstGame) add('<b>First game:</b> use 404 Not Found (Copper), Neural Matrix (Silver) and HackMan (Gold).');
        break;
      }
      case 'setup.network': {
        var net = game.network, NV = window.DeckersNetView, NT = window.Deckers.Network;
        if (!net || !NV) { out = '<p>Shuffle the 5 server randomizer cards and place the tiles in the order drawn.</p>'; break; }
        var rnd = net.label === 'random';
        out = '<p>' + (rnd ? 'A random network: place the tiles in this order, starting with the Active Decker and taking turns.' : 'The suggested network from the rulebook (p. 7). Build it as shown, or randomize a new one.') + '</p>';
        out += '<div class="net-stage">' + NV.networkSvg(net, { animate: ui.netAnim }) + '<span class="net-tag">' + (rnd ? 'Random' : 'Suggested') + '</span></div>';
        out += '<div class="net-order">' + net.order.map(function (c, k) {
          return '<span class="ochip"><span class="ix">' + (k + 1) + '</span>' + NV.chipIcon(c) + NT.TILES[c].name + '</span>';
        }).join('') + '</div>';
        out += '<div class="row net-btns"><button class="btn amber" data-act="randomNet">Randomize</button>' +
          (rnd ? '<button class="btn ghost" data-act="suggestedNet">Use the suggested one</button>' : '') + '</div>';
        out += '<div class="note">Each new tile touches the network with at least 2 spaces, all numbers facing the same way.</div>';
        ui.netAnim = false;
        break;
      }
      case 'setup.profiles':
        out = '<p>Each player takes their profile card, avatar standee, ghost token and the 15-card command deck of their colour, and shuffles the deck.</p>';
        add('Put your avatar on your <b>entry space: space 6 of your home server</b>, with 1 Program of your starting type. Take a Commands &amp; Actions aid.');
        names.forEach(function (x) {
          var t = x.start === 'choose' ? 'a basic colour of your choice' : x.start;
          add('<b>' + x.name + ':</b> starting Program ' + esc(t) + (x.id === 'twins' ? '; place both avatars on the entry space.' : '.'), x.id === 'leiko' ? 'red' : '');
        });
        if (smc.greenSetup) add('<b>Glom:</b> every Program placed during setup is green instead.', 'red');
        break;
      case 'setup.smcsetup':
        out = '<p>Follow the setup on the ' + smc.name + ' card:</p>';
        smc.setup.forEach(function (x) { add(esc(x)); });
        break;
      case 'setup.blue': {
        var tiles = 5 - n;
        out = '<p>Count the server tiles without an avatar standee and place that many blue Programs anywhere on the network.</p>';
        add('With ' + plural(n, 'Decker', 'Deckers') + ' on their home servers that’s <b>' + plural(tiles, 'blue Program', 'blue Programs') + '</b>.' + (smc.greenSetup ? ' (Glom: place them as green.)' : ''));
        break;
      }

      case 'intel.smc':
        smc.rules.forEach(function (r) { add('<b>' + esc(r.when) + ':</b> ' + esc(r.text)); });
        break;
      case 'intel.obj':
        if (L.isGhostCycle(game)) {
          add('<b>Mother\u2019s Ghost</b> (Gold): fulfil its GOAL to win. It has an <b>EARLY TERMINATION</b> goal: the moment you meet it, flip the card and resolve SUCCESS without finishing the Command phase.', 'red');
          add('The Mother\u2019s Ghost token acts as a <b>white Guardian</b>: it clears its space, adds +4 to Resistance (+1 next door), and avatars can\u2019t enter (ghosts can). On Tempest, track its health on the left.');
        } else {
          add('Security level: <b>' + levelName(L.level(game)) + '</b>.' + (L.isLastCycle(game) ? ' This is the <b>final objective</b>: fulfil its GOAL to win.' : ' You don\u2019t have to fulfil it, but success softens what comes next.'));
        }
        add('<b>Learning the game?</b> The designer says peeking at the backs (SUCCESS / FAIL) is a fine variant while you learn.');
        if (smc.mustWinAll) add('<b>Sentinel:</b> you must fulfil every GOAL, or you lose.', 'red');
        break;
      case 'intel.first':
        add('Currently: <b>' + L.deckerById(L.activeDecker(game).id).name + '</b>.');
        break;

      case 'command.start':
        smcRules('Start of Turn');
        break;
      case 'command.spawn': {
        out = '<p>The SMC spawns new Sparks, one at a time. After each one, check for ' + termLink('transform') + ' and ' + termLink('explosion') + '.</p>';
        var k = L.sparksToSpawn(game), upg = L.upgradeById(cfg.upgrade);
        if (game.firstTurn) add('<b>Very first turn of the game:</b> skip this step.');
        else if (k.n === 0) add('No Sparks spawn in this cycle.');
        else add('<span class="spawn-line">' + spawnHex(L.isGhostCycle(game) ? 'gold' : L.level(game), k.n, k.color) + '<span>Spawn <b>' + sparkWord(k.n, k.color) + '</b>, one at a time.</span></span>');
        if (!game.firstTurn) {
          if (smc.dice === 'both') add(upg ? 'Roll the server die <b>once</b> for this step, then the black die for each Spark.' : 'For each Spark roll the server die and the black die.');
          if (smc.dice === 'black') add('Roll only the black die; the server is the Active Decker\u2019s.');
          if (smc.dice === 'server') add('Roll only the server die; the space is set by the rule below.');
          smcRules('Spawn');
          if (upg) {
            var bits = [];
            if (smc.dice === 'server') bits.push('roll the server die <b>once</b> and use that server for every Spark');
            if (upg.copperExtra && L.levelIndex(game) === 0) bits.push('1 extra Spark in Copper (counted above)');
            if (L.levelIndex(game) === 2) bits.push('Gold: the Sparks spawned here come out white (shown above); Sparks the SMC card places at Start of Turn stay black');
            if (bits.length) add('<b>' + upg.name + ':</b> ' + bits.join('; ') + '.');
          }
          if (smc.dice === 'both' || smc.dice === 'server') add('Server die shows the avatar? Use the Active Decker\u2019s server.');
          if (k.n > 0) out += watch(['one', 'transform', 'explosion', 'limited']);
        }
        break;
      }
      case 'command.action':
        out = actionPanel();
        break;
      case 'command.end': {
        var t = L.turnNumber(game), ad = L.deckerById(L.activeDecker(game).id);
        if (t === 3) add('<b>Third turn:</b> discard your whole hand, no card kept.');
        else if (ad.keep) add('<b>' + ad.name + ':</b> may keep up to ' + ad.keep + ' cards.');
        else add('You may keep 1 card for your next turn.');
        smcRules('End of Turn');
        break;
      }
      case 'command.draw':
        if (L.turnNumber(game) === 3) add('After your third turn your deck is empty, so there is nothing to draw.');
        break;
      case 'command.restock': {
        var left = L.withTurnsLeft(game).length - (L.turnNumber(game) === 3 ? 1 : 0);
        add(left > 0 ? 'Then pass the Active Decker token. You can keep it to take another turn yourself.' : 'That was the last turn: the SMC phase is next.');
        break;
      }

      case 'smc.attack':
        out = '<div class="attack">' +
          '<div class="atk"><span class="atk-n">1</span><div><b>Battles</b> on every space with ' + ico('program', 'red') + ' and ' + ico('spark') + ' or ' + ico('guardian') + ', in any order.' +
          '<ul><li>Run the ' + termLinkInfect() + ' procedure: dice plus bonuses, but <b>no cards</b>.</li><li>Higher Infect: remove all ' + ico('spark') + ico('guardian') + ' there. Tie or lower: remove 1 ' + ico('program', 'red') + '.</li>' +
          '<li>To the death: repeat until one side is gone from that space.</li></ul></div></div>' +
          '<div class="atk"><span class="atk-n">2</span><div><b>Clean-up</b> on every space where SMC pieces remain:' +
          '<ul><li>' + ico('guardian') + ' removes all ' + ico('program') + ' and ' + ico('install') + ' on its space.</li><li>' + ico('spark') + ' removes all ' + ico('program') + ' on its space. ' + ico('install') + ' are safe.</li>' +
          '<li>Captured Programs and avatars are not affected.</li></ul></div></div></div>';
        smcRules('SMC Attack');
        names.forEach(function (x) { if (x.id === 'oshin') add('<b>Oshin:</b> +1 Infect on his space in these battles too.'); });
        break;
      case 'smc.objective': {
        var r = game.results[game.cycleIdx];
        out += '<div class="row result">' +
          '<button class="btn success' + (r === 'success' ? ' on' : '') + '" data-act="objective" data-v="success">Success</button>' +
          '<button class="btn fail' + (r === 'fail' ? ' on' : '') + '" data-act="objective" data-v="fail">Fail</button></div>';
        if (L.isLastCycle(game)) add('Final objective: <b>Success wins the game</b>, Fail loses it.');
        if (smc.mustWinAll) add('<b>Sentinel:</b> a Fail ends the game.', 'red');
        break;
      }
      case 'smc.move':
        out += '<div class="arrows"><div><b class="ar">\u2191</b> Arrow up: the Sparks on the <b>lowest-numbered</b> space of that server that has any Sparks move up 1 space.</div>' +
          '<div><b class="ar">\u2193</b> Arrow down: the Sparks on the <b>highest-numbered</b> space that has any Sparks move down 1 space.</div>' +
          '<div>Each arrow moves the Sparks of <b>one space only</b>.</div></div>';
        out += '<div class="watch"><span class="rl">While moving</span>' +
          '<div class="w"><span><b>Guardian in the way</b> Skip over it to the next space. No Explosion here.</span>' + q(['moveSparks'], 'Move Sparks') + '</div>' +
          '<div class="w"><span><b>Transform</b> 3 Sparks in a space still become a Guardian (white if any Spark was white).</span>' + q(['transform'], 'Transform') + '</div>' +
          '<div class="w"><span><b>One at a time</b> Move Sparks one by one, checking after each.</span>' + q(['spawn'], 'One at a time') + '</div></div>';
        smcRules('Move Sparks');
        if (L.isLastCycle(game)) add('Final cycle: nothing left to move.');
        break;
    }
    return out;
  }

  /* ---------- Action step: pick an action, then follow its checklist ---------- */
  var CREW_TIPS = {
    hettie: { move: 'Hettie may carry 1 extra Program of any colour or 1 Spark.' },
    monty: { ghost: 'Monty: on a green Program or Installation, ghost to any space with an Installation, or to any space of a server that has a green Installation.' },
    tilda: { upload: 'Tilda: 2 yellow commands upload 1 yellow Program.', modify: 'Tilda uploads yellow cheaply, which feeds Modify.' },
    oshin: { infect: 'Oshin: +1 Infect on the space with his avatar or ghost.' },
    angel: { move: 'Angel: a Spark that would enter her avatar\u2019s space can go to an adjacent space instead.' },
    rupert: { upload: 'Rupert: pay 3 purple to upload a purple Program (max 1 per space).', modify: 'Rupert: pay yellow + purple to modify a Spark into a purple Program.' }
  };

  function guideById(id) { return D.ACTION_GUIDES.filter(function (g) { return g.id === id; })[0]; }
  function guideColor(g) { return g.color === 'std' ? 'var(--navy)' : 'var(--' + g.color + ')'; }

  function cmdById(id) { return D.COMMANDS.filter(function (c) { return c.id === id; })[0]; }

  function actionPanel() {
    var done = game.turnActions || [];
    var h = '<p>' + '<b>Perform as many actions as you want, in any order</b>, as long as your cards can pay for them. One action at a time, each paid with cards played as one set; extra commands are lost. Tap an action to see how it works, then choose it.' + '</p>';
    if (L.turnNumber(game) < 3) h += '<div class="note keep">1 card may be kept for next turn.</div>';
    if (done.length) {
      h += '<div class="done-actions"><span class="rl">Chosen this turn</span>' + done.map(function (id, i) {
        var g = guideById(id); return '<button class="act-chip" style="--c:' + guideColor(g) + '" data-act="unchoose" data-i="' + i + '" aria-label="Remove ' + esc(g.name) + '">' + esc(g.name) + ' ✕</button>';
      }).join('') + '</div>';
    }
    var crewIds = game.deckers.map(function (x) { return x.id; });
    var ids = D.COMMANDS.map(function (c) { return c.id; }).concat(D.ACTION_GUIDES.filter(function (g) { return g.only && crewIds.indexOf(g.only) >= 0; }).map(function (g) { return g.id; }));
    h += '<div class="tiles">' + ids.map(function (id) {
      var g = guideById(id), c = cmdById(id), n = done.filter(function (x) { return x === id; }).length;
      return '<button class="tile" style="--c:' + guideColor(g) + '" data-act="detail" data-id="' + id + '"><span class="nm">' + (c && /^(red|blue|green|yellow|purple)$/.test(c.color) ? '<img class="cmd-ic" src="assets/icons/symbols/command-' + c.color + '.svg" alt="">' : '') + esc(c ? c.name : g.name) + (n ? ' <span class="cnt">×' + n + '</span>' : '') + '</span><span class="cost">Cost: ' + esc(c ? c.cost : g.cost) + '</span><span class="tl">' + esc(c ? c.tile : (g.need[0] || '')) + '</span></button>';
    }).join('') + '</div>';
    return h;
  }

  /* Action sheet: the full Commands & Actions entry, how-to, and "Choose" */
  function actionSheet() {
    var id = ui.detail, g = guideById(id), c = cmdById(id);
    var canChoose = game && game.phase === 'command' && !game.choosingNext && L.steps(game)[game.step] && (game.checked || []).indexOf(2) < 0;
    var h = '<div class="scrim" data-act="closeSheet"><div class="sheet act-sheet" data-stop="1" role="dialog" aria-modal="true" style="--c:' + guideColor(g) + '">';
    h += '<div class="act-sheet-head"><div><div class="nm">' + esc(c ? c.name : g.name) + '</div><div class="cost">Cost: ' + esc(c ? c.cost : g.cost) + '</div></div>' + q(g.refs, g.name) + '<button class="icon-btn" data-act="closeSheet" aria-label="Close">✕</button></div>';
    h += '<div class="panel-body">';
    if (c && c.desc) h += '<p class="desc">' + esc(c.desc) + '</p>';
    var cond = c ? (c.conds || []) : g.need;
    if (cond.length) h += '<div class="cond-box"><span class="rl">Only if</span><ul>' + cond.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
    h += '<p class="small dim">\u201cYour space\u201d = the space where your avatar stands, or your ghost token when Ghosting.</p>';
    if (c) h += '<p class="eff-big">' + esc(c.effect) + '</p>';
    if (c && c.extra) h += '<div class="note">' + esc(c.extra) + '</div>';
    h += '<div class="rl">How to do it</div><ol class="howto">' + g.steps.map(function (st) {
      return '<li><span>' + esc(st.t) + '</span>' + q([st.ref], st.t) + '</li>';
    }).join('') + '</ol>';
    if (g.tip) h += '<div class="note">' + esc(g.tip) + '</div>';
    if (game) game.deckers.forEach(function (d) {
      var tip = CREW_TIPS[d.id] && CREW_TIPS[d.id][g.id];
      if (tip) h += '<div class="note crew-note" style="--tint:var(--' + L.deckerById(d.id).color + '-t)">' + esc(tip) + '</div>';
    });
    h += '</div><div class="sheet-foot"><button class="btn ghost" data-act="closeSheet">Close</button>' +
      (canChoose ? '<button class="btn amber" data-act="choose" data-id="' + id + '">Choose this action</button>' : '') + '</div>';
    return h + '</div></div>';
  }

  /* Piece icons: tap one to see what it means */
  var ICON_INFO = {
    spark:     { name: 'Spark (black)', d: 'The SMC’s basic defence. Blocks Upload and Install on its space, adds +1 to Resistance, removes your Programs in the SMC Attack. 3 on a space transform into a Guardian.' },
    wspark:    { name: 'White Spark', d: 'Works like a black Spark, and also captures 1 Program on its space. A captured Program no longer counts; it leaves with the Spark.' },
    guardian:  { name: 'Guardian (black)', d: 'Made from 3 Sparks. Removes everything else on its space when it appears, adds +4 to Resistance (+1 next door), can’t be shifted or modified. A Spark entering its space explodes.' },
    wguardian: { name: 'White Guardian', d: 'Works like a black Guardian, and avatars can’t enter or stay on its space (ghosts can).' },
    program:   { name: 'Program', d: 'A Program of any colour (one colour shown = that colour only). Your basic piece, in the colour of the command that made it. Max 3 of each colour per space (1 purple).' },
    install:   { name: 'Installation', d: 'An Installation of any colour (one colour shown = that colour only). Made from 3 Programs of one colour. Max 1 per space, can’t be moved or shifted. Only Guardians remove it.' }
  };
  function ico(id, color) {
    var file = { spark: 'spark-black', wspark: 'spark-white', guardian: 'guardian-black', wguardian: 'guardian-white',
      program: 'program-' + (color || 'any'), install: 'installation-' + (color || 'any') }[id];
    var label = (color ? D.COLORS[color].name + ' ' : '') + ICON_INFO[id].name.toLowerCase();
    return '<button class="ico" data-act="icon" data-id="' + id + '" data-c="' + (color || '') + '" aria-label="' + esc(label) + '"><img src="assets/icons/symbols/' + file + '.svg" alt=""></button>';
  }
  function iconSheet() {
    var i = ICON_INFO[ui.icon.id], col = ui.icon.c;
    return '<div class="scrim" data-act="closeSheet"><div class="sheet icon-sheet" data-stop="1" role="dialog" aria-modal="true"><div class="panel-head"><span class="big-ico">' + ico(ui.icon.id, col || null) + '</span>' +
      esc((col ? D.COLORS[col].name + ' ' : '') + i.name) + '<button class="icon-btn" data-act="closeSheet" aria-label="Close" style="margin-left:auto">✕</button></div><div class="panel-body"><p>' + esc(i.d) + '</p></div></div></div>';
  }

  function termLinkInfect() { return '<button class="term" data-act="detail" data-id="infect">Infect</button>'; }
  function termLink(id) { return '<button class="term" data-act="term" data-id="' + id + '">' + esc(D.TERMS[id].name) + '</button>'; }

  function termSheet() {
    var t = D.TERMS[ui.term];
    var h = '<div class="scrim" data-act="closeSheet"><div class="sheet act-sheet" data-stop="1" role="dialog" aria-modal="true" style="--c:var(--navy)">';
    h += '<div class="act-sheet-head"><div><div class="nm">' + esc(t.name) + '</div></div>' + q([t.ref], t.name) + '<button class="icon-btn" data-act="closeSheet" aria-label="Close">✕</button></div><div class="panel-body">';
    h += '<p class="eff-big">' + esc(t.what) + '</p>';
    h += '<div class="rl">How to check</div><ol class="howto">' + t.check.map(function (x) { return '<li><span>' + esc(x) + '</span></li>'; }).join('') + '</ol>';
    h += '<div class="rl">When it happens</div><ol class="howto">' + t.steps.map(function (x) { return '<li><span>' + esc(x) + '</span></li>'; }).join('') + '</ol>';
    h += '<div class="note">' + esc(t.tip) + '</div>';
    h += '</div><div class="sheet-foot"><button class="btn ghost" data-act="closeSheet">Close</button></div>';
    return h + '</div></div>';
  }

  function rulesSheet() {
    return '<div class="scrim" data-act="closeSheet"><div class="sheet rules-sheet" data-stop="1" role="dialog" aria-modal="true">' + summary().replace('<div class="panel-head">Rules summary</div>', '<div class="panel-head">Rules summary<button class="icon-btn" data-act="closeSheet" aria-label="Close" style="margin-left:auto">✕</button></div>') + '</div></div>';
  }

  /* ---------- the right card: rules summary ---------- */
  var TABS = [['actions', 'Commands'], ['pieces', 'Pieces'], ['smc', 'SMC'], ['crew', 'Crew']];
  function summary() {
    var h = '<div class="panel-head">Rules summary</div><div class="tabs">' + TABS.map(function (t) {
      return '<button class="tab' + (ui.tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div><div class="panel-body"><div class="ref">';

    var item = function (color, title, extra, text, refs) {
      return '<div class="ref-item" style="--c:' + color + '"><span class="rbar"></span><div class="body"><div class="nm">' + title +
        (extra ? '<span class="cost">' + extra + '</span>' : '') + '</div><div class="tx">' + text + '</div></div>' + q(refs, title) + '</div>';
    };

    if (ui.tab === 'actions') {
      D.COMMANDS.forEach(function (a) {
        var c = a.color === 'std' ? 'var(--navy)' : 'var(--' + a.color + ')';
        h += item(c, a.name, 'Cost: ' + esc(a.cost), (a.conds && a.conds.length ? '<i>Only if: ' + esc(a.conds.join(' ')) + '</i> ' : '') + esc(a.effect) + (a.extra ? ' ' + esc(a.extra) : ''), [a.ref]);
      });
      h += item('var(--purple)', 'Purple', '3 any = 1', esc(D.LIMITS), ['purpleCmd', 'stacking']);
    } else if (ui.tab === 'pieces') {
      h += '<div class="rsec">Decker pieces</div><div class="pieces"><div class="ph"></div><div class="ph">Programs <small>max 3 per colour</small></div><div class="ph">Installations <small>max 1 per space</small></div>';
      D.DECKER_PIECES.forEach(function (x) {
        h += '<div class="pc" style="--c:var(--' + x.color + ')">' + D.COLORS[x.color].name + '</div><div class="pt">' + esc(x.program) + '</div><div class="pt">' + esc(x.install) + '</div>';
      });
      h += '</div><div class="rsec">SMC pieces</div>';
      D.SMC_PIECES.forEach(function (r) { h += item(r.id.indexOf('white') >= 0 || r.id === 'capture' || r.id === 'guardians' ? 'var(--muted)' : 'var(--ink-soft)', r.title, '', esc(r.text), [r.ref]); });
    } else if (ui.tab === 'smc') {
      var smc = L.smcById(game.config.smcId);
      var upg2 = L.upgradeById(game.config.upgrade);
      h += '<div class="smc-head">' + img(smcImg(smc.id), '', smc.name) + '<div><div class="nm">' + smc.name + (upg2 ? ' ' + upg2.id : '') + '</div><div class="stars">' + starsHtml(smc.stars, upg2 ? upg2.stars : 0) + '</div></div></div>';
      if (upg2) h += item('var(--alert)', upg2.name, '', 'Server die rolled once per Spawn step. ' + (upg2.copperExtra ? 'Copper: +1 Spark. ' : '') + 'Gold: black Sparks spawn white. Final cycle: Mother\u2019s Ghost.', ['smcs']);
      smc.rules.forEach(function (r) { h += item('var(--navy)', r.when, '', esc(r.text), ['smcs']); });
      h += item('var(--copper)', 'Spawn per turn', '', '<span class="hexes">' + spawnTable(game.config).map(function (t) { return spawnHex(t.level, t.n, t.color); }).join('') + '</span>', ['spawn']);
    } else {
      game.deckers.forEach(function (d) {
        var x = L.deckerById(d.id);
        h += '<div class="ref-item crew-ref" style="--c:var(--' + x.color + ');--tint:var(--' + x.color + '-t)"><span class="rbar"></span>' + img(deckerImg(x.id), 'mini', x.name) +
          '<div class="body"><div class="nm">' + x.name + '<span class="cost">' + D.COLORS[x.color].name + ' · ' + x.side + '</span></div><div class="tx">' + esc(x.ability) + '</div></div>' + q(['deckers'], x.name) + '</div>';
      });
    }
    return h + '</div></div>';
  }

  /* ======================================================================
     Sheets: rulebook binder, menu, game over
     ====================================================================== */
  var CONTENTS = [['setup', 'Setup'], ['seq', 'Sequence'], ['command', 'Turn'], ['sparks', 'Sparks'], ['guardians', 'Guardians'], ['action', 'Actions'],
    ['smcPhase', 'SMC phase'], ['refresh', 'Refresh'], ['upload', 'Standard'], ['move', 'Blue'], ['shift', 'Green'], ['modify', 'Yellow'],
    ['infect', 'Red'], ['purple', 'Purple'], ['smcs', 'SMCs'], ['deckers', 'Deckers'], ['objectives', 'Objectives']];
  var PAGES = 28;

  function sheetView() {
    if (ui.view === 'game' && game && game.phase === 'over') return overView();
    if (ui.sheet === 'menu') return menuView();
    if (ui.sheet === 'binder') return binderView();
    if (ui.sheet === 'action') return actionSheet();
    if (ui.sheet === 'rules') return rulesSheet();
    if (ui.sheet === 'term') return termSheet();
    if (ui.sheet === 'icon') return iconSheet();
    if (ui.sheet === 'legend') return legendSheet();
    return '';
  }

  function binderView() {
    var b = ui.binder, ref = b.ref ? D.REFS[b.ref] : null;
    var title = ref ? ref.t : 'Rulebook';
    var h = '<div class="scrim binder-scrim" data-act="closeSheet"><div class="binder" data-stop="1" role="dialog" aria-modal="true" aria-label="Rulebook">';
    h += '<div class="binder-head"><div class="ttl"><b>' + esc(title) + '</b><small>Page ' + b.page + ' of ' + PAGES + '</small></div>' +
      '<button class="btn ghost sm" data-act="zoom">' + (b.zoom ? 'Fit' : 'Zoom') + '</button><button class="icon-btn dark" data-act="closeSheet" aria-label="Close">✕</button></div>';
    var chips = b.refs.length > 1 ? b.refs : null;
    h += '<div class="chips">' + (chips ? chips.map(function (r) {
      return '<button class="chip' + (r === b.ref ? ' on' : '') + '" data-act="ref" data-refs="' + r + '" data-keep="1">' + esc(D.REFS[r].t) + '</button>';
    }).join('') : CONTENTS.map(function (c) {
      return '<button class="chip' + (D.REFS[c[0]].p === b.page ? ' on' : '') + '" data-act="ref" data-refs="' + c[0] + '" data-plain="1">' + c[1] + '</button>';
    }).join('')) + '</div>';
    h += '<div class="viewer' + (b.zoom ? ' zoom' : '') + '" id="viewer"><div class="pagebox">' +
      '<img src="assets/pages/p-' + String(b.page).padStart(2, '0') + '.jpg" alt="Rulebook page ' + b.page + '">';
    if (ref && ref.p === b.page && ref.box && !b.plain) {
      var x = ref.box;
      h += '<div class="hl" style="left:' + (x[0] * 100) + '%;top:' + (x[1] * 100) + '%;width:' + ((x[2] - x[0]) * 100) + '%;height:' + ((x[3] - x[1]) * 100) + '%"></div>';
    }
    h += '</div></div>';
    h += '<div class="binder-foot"><button class="btn ghost" data-act="page" data-d="-1"' + (b.page <= 1 ? ' disabled' : '') + '>‹ Prev</button>' +
      '<button class="btn ghost" data-act="page" data-d="1"' + (b.page >= PAGES ? ' disabled' : '') + '>Next ›</button></div>';
    return h + '</div></div>';
  }

  function menuView() {
    return '<div class="scrim" data-act="closeSheet"><div class="sheet" data-stop="1"><div class="panel-head">Menu<button class="icon-btn" data-act="closeSheet" aria-label="Close" style="margin-left:auto">✕</button></div><div class="panel-body">' +
      '<button class="btn ghost block" data-act="binderFree">Open the rulebook</button>' +
      '<button class="btn ghost block" data-act="goIcons">Icon legend</button>' +
      '<button class="btn ghost block" data-act="goHome">Home</button>' +
      (game && ui.view === 'game' && game.phase !== 'over' ? '<button class="btn fail block" data-act="giveUp">We lost (out of Sparks or Guardians)</button>' : '') +
      '<button class="btn block" data-act="newGame">New game</button>' +
      '</div></div></div>';
  }

  function overView() {
    var won = game.outcome === 'won';
    return '<div class="scrim"><div class="sheet"><div class="over-hero"></div><div class="panel-body center">' +
      '<p class="over-title ' + (won ? 'win' : 'lose') + '">' + (won ? 'NETWORK CRACKED' : 'FLATLINED') + '</p>' +
      '<p class="lead">' + (won ? 'You fulfilled the final objective. Mother’s grip slips.' : 'The SMC holds the network this time.') + '</p>' +
      '<div class="row"><button class="btn ghost" data-act="undo">Undo</button><button class="btn ghost" data-act="goLog">Game log</button><button class="btn amber" data-act="newGame">New game</button></div>' +
      '</div></div></div>';
  }

  /* ======================================================================
     Events
     ====================================================================== */
  function openRefs(refs, keep, plain) {
    var b = ui.binder;
    if (!keep) b.refs = refs;
    b.ref = refs[0]; b.page = D.REFS[refs[0]].p; b.plain = !!plain;
    if (plain) b.refs = [];
    ui.sheet = 'binder';
    render();
    scrollToHighlight();
  }

  function scrollToHighlight() {
    requestAnimationFrame(function () {
      var v = document.getElementById('viewer'), hl = v && v.querySelector('.hl'), im = v && v.querySelector('img');
      if (!v) return;
      var go = function () {
        if (hl) v.scrollTop = Math.max(0, hl.offsetTop - 40);
        else v.scrollTop = 0;
      };
      if (im && !im.complete) im.addEventListener('load', go, { once: true }); else go();
    });
  }

  $app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    if (el.dataset.act === 'closeSheet' && el.classList.contains('scrim') && e.target !== el) return;
    var a = el.dataset.act, d = ui.draft;
    switch (a) {
      // new game form
      case 'draftSmc': {
        var s = L.smcById(el.dataset.id);
        d.smcId = s.id; d.firstGame = s.id === 'alpha-moby';
        break;
      }
      case 'draftDecker': {
        var x = L.deckerById(el.dataset.id), i = d.deckerIds.indexOf(x.id);
        if (i >= 0) d.deckerIds.splice(i, 1);
        else {
          var same = d.deckerIds.filter(function (id) { return L.deckerById(id).color === x.color; })[0];
          if (same) d.deckerIds.splice(d.deckerIds.indexOf(same), 1, x.id);
          else if (d.deckerIds.length < 4) d.deckerIds.push(x.id);
        }
        break;
      }
      case 'draftUpgrade': d.upgrade = el.dataset.v || null; break;
      case 'startGame':
        game = L.newGame(d); hist = []; ui.view = 'game'; save(); window.scrollTo(0, 0);
        break;

      // game
      case 'next': dispatch({ type: 'next' }); return;
      case 'gotoStep': dispatch({ type: 'gotoStep', index: +el.dataset.i }); return;
      case 'pickDecker': dispatch({ type: 'pickDecker', index: +el.dataset.i }); return;
      case 'objective': dispatch({ type: 'objective', result: el.dataset.v }); return;
      case 'checkAll': dispatch({ type: 'checkAll' }); return;
      case 'toggleStep': dispatch({ type: 'toggleStep', index: +el.dataset.i }); return;
      case 'detail': ui.detail = el.dataset.id; ui.sheet = 'action'; break;
      case 'choose': ui.sheet = null; dispatch({ type: 'chooseAction', id: el.dataset.id }); return;
      case 'unchoose': dispatch({ type: 'unchooseAction', index: +el.dataset.i }); return;
      case 'rules': ui.sheet = 'rules'; break;
      case 'icon': ui.icon = { id: el.dataset.id, c: el.dataset.c }; ui.sheet = 'icon'; break;
      case 'term': ui.term = el.dataset.id; ui.sheet = 'term'; break;
      case 'hp': dispatch({ type: 'ghostHp', d: +el.dataset.d }); return;
      case 'earlyWin': dispatch({ type: 'earlyWin' }); return;
      case 'randomNet': ui.netAnim = true; dispatch({ type: 'randomNetwork' }); return;
      case 'suggestedNet': ui.netAnim = true; dispatch({ type: 'suggestedNetwork' }); return;
      case 'undo':
        if (hist.length) {
          if (game && game.logged && gameLog[0] && gameLog[0].auto) { gameLog.shift(); saveLog(); }
          game = hist.pop(); save();
        }
        break;
      case 'tab': ui.tab = el.dataset.v; break;

      // sheets
      case 'ref': openRefs(el.dataset.refs.split(','), !!el.dataset.keep, !!el.dataset.plain); return;
      case 'binder':
      case 'binderFree': {
        var st = game && L.steps(game)[game.step];
        if (a === 'binder' && st) { openRefs(st.refs); return; }
        ui.binder = { ref: 'seq', page: D.REFS.seq.p, zoom: false, refs: [], plain: true };
        ui.sheet = 'binder';
        break;
      }
      case 'pageAt':
        ui.binder = { ref: null, page: +el.dataset.p, zoom: false, refs: [], plain: true };
        ui.sheet = 'binder';
        break;
      case 'page': {
        var b = ui.binder; b.page = Math.max(1, Math.min(PAGES, b.page + (+el.dataset.d)));
        render(); scrollToHighlight(); return;
      }
      case 'zoom': ui.binder.zoom = !ui.binder.zoom; render(); scrollToHighlight(); return;
      case 'menu': ui.sheet = 'menu'; break;
      case 'closeSheet': ui.sheet = null; break;
      case 'theme': ui.theme = el.dataset.v; save(); break;
      case 'giveUp': ui.sheet = null; dispatch({ type: 'giveUp' }); return;
      case 'newGame':
        ui.sheet = null; ui.draft = defaultDraft(); ui.view = 'new';
        break;
      case 'goHome': ui.sheet = null; ui.view = 'home'; ui.logForm = null; window.scrollTo(0, 0); break;
      case 'goNew': ui.draft = defaultDraft(); ui.view = 'new'; window.scrollTo(0, 0); break;
      case 'goGame': if (game) ui.view = 'game'; window.scrollTo(0, 0); break;
      case 'goLog': ui.view = 'log'; window.scrollTo(0, 0); break;
      case 'goForget': ui.view = 'forget'; window.scrollTo(0, 0); break;
      case 'goIcons': ui.view = 'icons'; ui.sheet = null; window.scrollTo(0, 0); break;
      case 'legend': ui.legend = el.dataset.id; ui.sheet = 'legend'; break;
      case 'logNew': ui.logForm = { date: new Date().toISOString().slice(0, 10), smcId: D.SMCS[0].id, upgrade: '', deckerIds: [], result: 'won', notes: '' }; break;
      case 'logCancel': ui.logForm = null; break;
      case 'logSet': ui.logForm[el.dataset.k] = el.dataset.v; break;
      case 'logDecker': {
        var ids = ui.logForm.deckerIds, k = ids.indexOf(el.dataset.v);
        if (k >= 0) ids.splice(k, 1); else if (ids.length < 4) ids.push(el.dataset.v);
        break;
      }
      case 'logSave': {
        var f = ui.logForm;
        gameLog.unshift({ date: f.date, smcId: f.smcId, upgrade: f.upgrade || null, deckerIds: f.deckerIds.slice(), result: f.result, cycles: [], notes: f.notes, auto: false });
        saveLog(); ui.logForm = null;
        break;
      }
      case 'logDel': gameLog.splice(+el.dataset.i, 1); saveLog(); break;
    }
    render();
  });

  $app.addEventListener('input', function (e) {
    var f = e.target.dataset && e.target.dataset.field;
    if (f && ui.logForm) ui.logForm[f] = e.target.value;
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && ui.sheet) { ui.sheet = null; render(); }
  });

  render();
})();
