/* Deckers Helper: game-flow logic. Pure functions over plain JSON state, no DOM.
   reduce(state, action) -> new state. Keep this file free of UI so the native
   iPad build can port it one-to-one (or run it as-is in a JS engine). */
(function (root) {
  'use strict';
  var D = root.DeckersData;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function smcById(id) { return D.SMCS.filter(function (s) { return s.id === id; })[0]; }
  function deckerById(id) { return D.DECKERS.filter(function (d) { return d.id === id; })[0]; }

  function upgradeById(id) { return D.UPGRADES.filter(function (u) { return u.id === id; })[0] || null; }

  /* cfg: { smcId, deckerIds[], upgrade: null | '2.0' | '2.1', firstGame }
     Cycles come from the SMC card; an upgrade adds a final Mother's Ghost (Gold) cycle. */
  function newGame(cfg) {
    var smc = smcById(cfg.smcId), levels = [];
    ['copper', 'silver', 'gold'].forEach(function (id, i) {
      for (var n = 0; n < smc.cycles[i]; n++) levels.push(id);
    });
    if (cfg.upgrade) levels.push('ghost');
    return {
      v: 4,
      config: clone(cfg),
      cycles: levels,              // e.g. ['copper','silver','gold']
      cycleIdx: 0,
      phase: 'setup',              // setup | intel | command | smc | refresh | over
      step: 0,                     // first unticked step of the phase
      network: firstNetwork(),     // server tiles: { order, tiles, label }
      checked: [],                 // ticked step indices of the current phase / turn
      deckers: cfg.deckerIds.map(function (id) { return { id: id, turns: 0 }; }),
      active: 0,                   // index into deckers
      firstTurn: true,             // the very first turn of the game skips the Spawn step
      choosingNext: false,         // after a turn: waiting for the next Active Decker
      turnActions: [],             // action ids done this turn (Action step)
      results: [],                 // per cycle: 'success' | 'fail'
      outcome: null,               // 'won' | 'lost'
      log: []
    };
  }

  function steps(s) { return D.PHASE_STEPS[s.phase] || []; }
  function level(s) { return s.cycles[s.cycleIdx]; }
  function levelIndex(s) { var l = level(s); return l === 'ghost' ? 2 : ['copper', 'silver', 'gold'].indexOf(l); }
  function isGhostCycle(s) { return level(s) === 'ghost'; }
  function isLastCycle(s) { return s.cycleIdx === s.cycles.length - 1; }
  function activeDecker(s) { return s.deckers[s.active]; }
  function turnNumber(s) { return activeDecker(s).turns + 1; }   // 1..3 for the turn in progress
  /* Sparks the SMC spawns in this turn's Spawn step: { n, color } (n = 0 on the very first turn). */
  function sparksToSpawn(s) {
    var smc = smcById(s.config.smcId), up = upgradeById(s.config.upgrade), i = levelIndex(s);
    var n = smc.spawn[i], c = smc.sparks[i];
    if (up && i === 0) n += up.copperExtra;
    if (up && i === 2) c = 'white';
    return { n: s.firstTurn ? 0 : n, color: c, base: n };
  }
  function withTurnsLeft(s) { return s.deckers.filter(function (d) { return d.turns < 3; }); }

  /* Can the primary button move on? Returns null if yes, or the reason it can't. */
  function blocker(s) {
    if (s.phase === 'command' && s.choosingNext) return 'Tap the Decker who takes the next turn';
    if (s.phase === 'smc' && !s.results[s.cycleIdx]) return 'Mark the objective: Success or Fail';
    var left = steps(s).length - (s.checked || []).length;
    if (left > 0) return left === 1 ? '1 step to check' : left + ' steps to check';
    return null;
  }

  function resetTurn(s) { s.turnActions = []; }
  function resetSteps(s) { s.checked = []; s.step = 0; }
  function check(s, id, on) {
    var i = -1; steps(s).forEach(function (st, k) { if (st.id === id) i = k; });
    if (i < 0) return;
    var c = s.checked || [], k = c.indexOf(i);
    if (on && k < 0) c.push(i);
    if (!on && k >= 0) c.splice(k, 1);
    s.checked = c; firstOpen(s);
  }
  function firstOpen(s) {
    var n = steps(s).length, i = 0;
    while (i < n && s.checked.indexOf(i) >= 0) i++;
    s.step = Math.min(i, n - 1);
  }

  function note(s, text) { s.log.push({ c: s.cycleIdx, text: text }); }

  function firstNetwork() {
    var N = root.Deckers && root.Deckers.Network;
    if (!N) return null;
    var n = clone(N.FIRST_GAME); n.label = 'suggested'; return n;
  }
  function randomNetwork() {
    var n = root.Deckers.Network.randomize({ style: 'tight' }); n.label = 'random'; return n;
  }

  function reduce(prev, a) {
    var s = clone(prev);
    var list = steps(s);
    switch (a.type) {
      case 'gotoStep':
        if (a.index >= 0 && a.index < list.length) s.step = a.index;
        return s;

      case 'checkAll':
        s.checked = list.map(function (x, i) { return i; }); firstOpen(s);
        return s;

      case 'toggleStep': {
        if (a.index < 0 || a.index >= list.length) return s;
        var c0 = s.checked || [], j = c0.indexOf(a.index);
        if (j >= 0) c0.splice(j, 1); else c0.push(a.index);
        s.checked = c0; firstOpen(s);
        return s;
      }

      case 'pickDecker': {
        var d = s.deckers[a.index];
        if (!d || d.turns >= 3) return s;
        s.active = a.index;
        if (s.choosingNext) { s.choosingNext = false; resetSteps(s); resetTurn(s); }
        if (s.phase === 'intel') check(s, 'first', true);
        return s;
      }

      case 'randomNetwork':
        s.network = randomNetwork(); return s;
      case 'suggestedNetwork':
        s.network = firstNetwork(); return s;

      case 'chooseAction':
        s.turnActions = (s.turnActions || []).concat(a.id);
        return s;

      case 'unchooseAction':
        s.turnActions = (s.turnActions || []).filter(function (x, i) { return i !== a.index; });
        return s;

      case 'ghostHp': {
        var start = 4 * s.deckers.length;
        s.ghostHp = Math.max(0, (s.ghostHp == null ? start : s.ghostHp) + a.d);
        return s;
      }

      case 'earlyWin':
        s.results[s.cycleIdx] = 'success'; s.phase = 'over'; s.outcome = 'won'; note(s, 'Mother\u2019s Ghost defeated (early termination)');
        return s;

      case 'objective':
        s.results[s.cycleIdx] = a.result;
        check(s, 'objective', true);
        return s;

      case 'next': {
        if (blocker(s)) return s;
        resetSteps(s);
        return finishPhase(s);
      }

      case 'giveUp':
        s.phase = 'over'; s.outcome = 'lost'; note(s, 'Game lost');
        return s;
    }
    return s;
  }

  // Called when the last step of a phase is done.
  function finishPhase(s) {
    switch (s.phase) {
      case 'setup':
        s.phase = 'intel';
        return s;

      case 'intel':
        s.phase = 'command'; s.choosingNext = false;
        return s;

      case 'command': {
        var d = activeDecker(s);
        d.turns++;
        note(s, deckerById(d.id).name + ' finished turn ' + d.turns);
        s.firstTurn = false;
        resetTurn(s);
        var left = withTurnsLeft(s);
        if (left.length === 0) { s.phase = 'smc'; return s; }
        if (left.length === 1) { s.active = s.deckers.indexOf(left[0]); return s; }
        s.choosingNext = true;   // the player may also keep the token (consecutive turns)
        return s;
      }

      case 'smc': {
        var res = s.results[s.cycleIdx];
        var smc = smcById(s.config.smcId);
        if (res === 'fail' && smc && smc.mustWinAll) { s.phase = 'over'; s.outcome = 'lost'; return s; }
        if (isLastCycle(s)) { s.phase = 'over'; s.outcome = res === 'success' ? 'won' : 'lost'; return s; }
        s.phase = 'refresh';
        return s;
      }

      case 'refresh':
        s.cycleIdx++;
        s.phase = 'intel'; s.choosingNext = false;
        s.deckers.forEach(function (d) { d.turns = 0; });
        return s;
    }
    return s;
  }

  root.DeckersLogic = {
    clone: clone, smcById: smcById, deckerById: deckerById,
    upgradeById: upgradeById, isGhostCycle: isGhostCycle,
    newGame: newGame, reduce: reduce, blocker: blocker, steps: steps,
    level: level, levelIndex: levelIndex, isLastCycle: isLastCycle,
    activeDecker: activeDecker, turnNumber: turnNumber,
    sparksToSpawn: sparksToSpawn, withTurnsLeft: withTurnsLeft
  };
})(typeof window !== 'undefined' ? window : globalThis);
