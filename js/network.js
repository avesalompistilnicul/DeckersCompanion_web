/* Deckers: server tiles and network randomizer. Pure data + functions, no DOM.
   Port this file as-is (or translate it) for the native iPad build.

   Grid: flat-topped hexes in "doubled-height" coordinates {c, r}.
   Neighbours differ by (0,±2) or (±1,±1). Every cell of one network shares the parity of c + r.
   A placed tile is stored as the coordinates of its space 6 (the centre); the tile is never rotated,
   because the rulebook requires all tiles to keep the same number orientation. */
(function (root) {
  'use strict';

  var DIRS = { N: [0, -2], NE: [1, -1], SE: [1, 1], S: [0, 2], SW: [-1, 1], NW: [-1, -1] };
  var DIR_LIST = [DIRS.N, DIRS.NE, DIRS.SE, DIRS.S, DIRS.SW, DIRS.NW];

  /* The five single-coloured server tiles, read from photos of the physical tiles (numbers upright).
     Each tile is space 6 plus five of its six neighbours; `spaces` gives the direction of spaces 1-5
     from space 6. (Pattern: the numbers run anticlockwise, starting just after the missing side.) */
  var TILES = {
    red:    { name: 'Red',    shape: 'triangle', spaces: { 1: 'SW', 2: 'S',  3: 'SE', 4: 'NE', 5: 'N'  } },
    purple: { name: 'Purple', shape: 'cross',    spaces: { 1: 'NW', 2: 'SW', 3: 'S',  4: 'SE', 5: 'NE' } },
    yellow: { name: 'Yellow', shape: 'pentagon', spaces: { 1: 'NE', 2: 'N',  3: 'NW', 4: 'SW', 5: 'S'  } },
    green:  { name: 'Green',  shape: 'circle',   spaces: { 1: 'S',  2: 'SE', 3: 'NE', 4: 'N',  5: 'NW' } },
    blue:   { name: 'Blue',   shape: 'square',   spaces: { 1: 'SE', 2: 'NE', 3: 'N',  4: 'NW', 5: 'SW' } }
  };
  var COLORS = ['red', 'purple', 'yellow', 'green', 'blue'];

  /* Rulebook p. 7: the suggested network for a first game (tile order is the rulebook's colour order). */
  var FIRST_GAME = {
    order: ['red', 'purple', 'yellow', 'blue', 'green'],
    tiles: [
      { color: 'red',    c: 1, r: 4 },
      { color: 'purple', c: 4, r: 3 },
      { color: 'yellow', c: 7, r: 2 },
      { color: 'blue',   c: 6, r: 7 },
      { color: 'green',  c: 3, r: 8 }
    ]
  };

  /* Placement rule (rulebook p. 6, step 3b): every tile after the first must connect to the placed
     tiles "with at least two spaces touching existing spaces". Read as: at least two different spaces
     of the new tile are each adjacent to an already placed space. */
  var MIN_TOUCHING_SPACES = 2;

  function key(c, r) { return c + ',' + r; }

  /* Offsets of spaces 1-6 of a tile relative to its space 6. */
  function tileOffsets(color) {
    var t = TILES[color], out = [{ n: 6, dc: 0, dr: 0 }];
    for (var n = 1; n <= 5; n++) { var d = DIRS[t.spaces[n]]; out.push({ n: n, dc: d[0], dr: d[1] }); }
    return out;
  }

  /* Every space of a placed tile: [{color, n, c, r}]. */
  function tileSpaces(tile) {
    return tileOffsets(tile.color).map(function (o) { return { color: tile.color, n: o.n, c: tile.c + o.dc, r: tile.r + o.dr }; });
  }

  /* Every space of a network (array of placed tiles). */
  function spaces(tiles) {
    var out = [];
    tiles.forEach(function (t) { out = out.concat(tileSpaces(t)); });
    return out;
  }

  function adjacent(a, b) {
    var dc = Math.abs(a.c - b.c), dr = Math.abs(a.r - b.r);
    return (dc === 0 && dr === 2) || (dc === 1 && dr === 1);
  }

  /* Spaces next to a given space (any server). Useful for movement / adjacency rules later. */
  function neighbours(tiles, space) {
    var map = indexSpaces(spaces(tiles)), out = [];
    DIR_LIST.forEach(function (d) { var s = map[key(space.c + d[0], space.r + d[1])]; if (s) out.push(s); });
    return out;
  }

  function indexSpaces(list) {
    var m = {};
    list.forEach(function (s) { m[key(s.c, s.r)] = s; });
    return m;
  }

  /* How a candidate tile would touch the placed spaces: null if it overlaps, otherwise
     { touching: distinct new spaces next to placed ones, contacts: adjacent pairs }. */
  function contact(occupied, tile) {
    var newSpaces = tileSpaces(tile), touching = 0, contacts = 0;
    for (var i = 0; i < newSpaces.length; i++) {
      var s = newSpaces[i];
      if (occupied[key(s.c, s.r)]) return null;
      var here = 0;
      for (var j = 0; j < DIR_LIST.length; j++) if (occupied[key(s.c + DIR_LIST[j][0], s.r + DIR_LIST[j][1])]) here++;
      if (here) touching++;
      contacts += here;
    }
    return { touching: touching, contacts: contacts };
  }

  /* All legal positions for `color` next to the placed tiles: [{c, r, touching, contacts}]. */
  function legalPlacements(tiles, color) {
    if (!tiles.length) return [{ c: 0, r: 0, touching: 0, contacts: 0 }];
    var occupied = indexSpaces(spaces(tiles)), offs = tileOffsets(color), seen = {}, out = [];
    Object.keys(occupied).forEach(function (k) {
      var s = occupied[k];
      DIR_LIST.forEach(function (d) {
        var tc = s.c + d[0], tr = s.r + d[1];
        if (occupied[key(tc, tr)]) return;
        offs.forEach(function (o) {
          var c = tc - o.dc, r = tr - o.dr, id = key(c, r);
          if (seen[id]) return;
          seen[id] = true;
          var info = contact(occupied, { color: color, c: c, r: r });
          if (info && info.touching >= MIN_TOUCHING_SPACES) out.push({ c: c, r: r, touching: info.touching, contacts: info.contacts });
        });
      });
    });
    return out;
  }

  /* Checks a network against the setup rules, in its placement order. */
  function validate(network) {
    var placed = [], problems = [];
    network.order.forEach(function (color, i) {
      var t = find(network.tiles, color);
      if (!t) { problems.push(color + ' is missing'); return; }
      if (i > 0) {
        var info = contact(indexSpaces(spaces(placed)), t);
        if (!info) problems.push(color + ' overlaps another tile');
        else if (info.touching < MIN_TOUCHING_SPACES) problems.push(color + ' touches with only ' + info.touching + ' space(s)');
      }
      placed.push(t);
    });
    return { ok: !problems.length, problems: problems };
  }

  function find(tiles, color) { for (var i = 0; i < tiles.length; i++) if (tiles[i].color === color) return tiles[i]; return null; }

  function shuffle(list, rng) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  function pickWeighted(items, weight, rng) {
    var total = 0, ws = items.map(function (it) { var w = weight(it); total += w; return w; });
    var x = rng() * total;
    for (var i = 0; i < items.length; i++) { x -= ws[i]; if (x <= 0) return items[i]; }
    return items[items.length - 1];
  }

  /* Bounding box of a network in hex-radius units (for drawing and for keeping layouts screen-friendly). */
  function bounds(tiles) {
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, h = Math.sqrt(3) / 2;
    spaces(tiles).forEach(function (s) {
      var x = 1.5 * s.c, y = h * s.r;
      minX = Math.min(minX, x - 1); maxX = Math.max(maxX, x + 1);
      minY = Math.min(minY, y - h); maxY = Math.max(maxY, y + h);
    });
    return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, w: maxX - minX, h: maxY - minY };
  }

  /* Simulates step 3a-3b: shuffle the 5 server randomizer cards, then place each drawn tile.
     opts.style: 'tight' (default) favours spots with many contacts, like players tend to build;
                 'loose' picks any legal spot with equal chance (sprawling networks and holes).
     opts.rng: a function returning [0, 1); defaults to Math.random.
     Returns { order: [colours in draw order], tiles: [{color, c, r}] } with space 6 of the first tile at 0,0. */
  function randomize(opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random, style = opts.style || 'tight';
    for (var attempt = 0; attempt < 50; attempt++) {
      var order = shuffle(COLORS, rng), tiles = [], ok = true;
      for (var i = 0; i < order.length && ok; i++) {
        var options = legalPlacements(tiles, order[i]);
        if (!options.length) { ok = false; break; }
        var spot = pickWeighted(options, function (o) {
          if (style === 'loose') return 1;
          var b = bounds(tiles.concat([{ color: order[i], c: o.c, r: o.r }]));
          var aspect = Math.max(b.w / b.h, b.h / b.w);
          return Math.pow(o.contacts, 3) / Math.pow(aspect, 2);
        }, rng);
        tiles.push({ color: order[i], c: spot.c, r: spot.r });
      }
      if (ok) return { order: order, tiles: tiles };
    }
    throw new Error('Could not build a network');
  }

  var api = {
    DIRS: DIRS, TILES: TILES, COLORS: COLORS, FIRST_GAME: FIRST_GAME, MIN_TOUCHING_SPACES: MIN_TOUCHING_SPACES,
    tileSpaces: tileSpaces, spaces: spaces, adjacent: adjacent, neighbours: neighbours,
    legalPlacements: legalPlacements, validate: validate, randomize: randomize, bounds: bounds
  };
  root.Deckers = root.Deckers || {};
  root.Deckers.Network = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
