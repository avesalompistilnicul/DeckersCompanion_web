/* Deckers: network drawing (SVG strings), taken from the server randomizer. Uses Deckers.Network; no DOM. */
(function (root) {
  'use strict';
  var N = root.Deckers.Network;
  var R = 100, H = Math.sqrt(3) / 2 * R;

  /* Tile art colours, sampled from the photos of the physical tiles. */
  var ART = {
    red:    { main: '#F2412E', dark: '#3A1411', mid: '#5A1F18' },
    purple: { main: '#E25CC6', dark: '#2E1631', mid: '#4A2448' },
    yellow: { main: '#EEE52C', dark: '#33220F', mid: '#4D3517' },
    green:  { main: '#9CD13C', dark: '#1B2619', mid: '#2C3B24' },
    blue:   { main: '#8FCDEB', dark: '#1B2933', mid: '#2A4150' }
  };

  /* ---------- Drawing ---------- */
  function hexPoints(cx, cy, rad) {
    var p = [];
    for (var i = 0; i < 6; i++) { var a = Math.PI / 3 * i; p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1)); }
    return p.join(' ');
  }

  function shapeSvg(shape, x, y, s, fill, extra) {
    extra = extra || ''; x = +x; y = +y; s = +s;
    switch (shape) {
      case 'triangle':
        return '<polygon points="' + [x, y - s * 1.05, x + s * 1.15, y + s * .85, x - s * 1.15, y + s * .85].join(',') + '" fill="' + fill + '"' + extra + '/>';
      case 'pentagon':
        return '<polygon points="' + [x - s, y - s * .85, x + s, y - s * .85, x + s, y + s * .2, x, y + s, x - s, y + s * .2].join(',') + '" fill="' + fill + '"' + extra + '/>';
      case 'circle':
        return '<circle cx="' + x + '" cy="' + y + '" r="' + s + '" fill="' + fill + '"' + extra + '/>';
      case 'square':
        return '<rect x="' + (x - s * .92) + '" y="' + (y - s * .92) + '" width="' + s * 1.84 + '" height="' + s * 1.84 + '" rx="' + s * .2 + '" fill="' + fill + '"' + extra + '/>';
      case 'cross': {
        var a = s * .42, b = s * 1.05, pts = [];
        /* a fat "X": plus sign rotated 45 degrees */
        [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach(function (q) {
          var c = Math.SQRT1_2; pts.push((x + (q[0] - q[1]) * c).toFixed(1), (y + (q[0] + q[1]) * c).toFixed(1));
        });
        return '<polygon points="' + pts.join(',') + '" fill="' + fill + '"' + extra + '/>';
      }
    }
    return '';
  }

  function seeded(a, b, c) {
    var h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
    return function () { h = (h ^ (h >>> 13)) * 1274126177 | 0; h ^= h >>> 16; return ((h >>> 0) % 10000) / 10000; };
  }

  function spaceSvg(s) {
    var art = ART[s.color], shape = N.TILES[s.color].shape, x = 1.5 * R * s.c, y = H * s.r, h = '';
    h += '<polygon class="space-edge" points="' + hexPoints(x, y, R * .86) + '" fill="url(#g-' + s.color + ')" stroke="' + art.main + '" stroke-width="3.5"/>';
    h += '<polygon points="' + hexPoints(x, y, R * .8) + '" fill="none" stroke="' + art.main + '" stroke-opacity=".45" stroke-width="7" filter="url(#soft)"/>';
    /* faint texture of the tile's own shape, like the printed art */
    var rnd = seeded(s.c + 50, s.r + 50, s.color.length * 7 + s.n), tex = '';
    for (var i = 0; i < 6; i++) {
      var ang = rnd() * Math.PI * 2, dist = rnd() * R * .48;
      tex += shapeSvg(shape, (x + Math.cos(ang) * dist).toFixed(1), (y - R * .08 + Math.sin(ang) * dist * .8).toFixed(1), (R * (.07 + rnd() * .1)).toFixed(1), art.main);
    }
    h += '<g class="tex" opacity=".14">' + tex + '</g>';
    var big = s.n === 6, bs = big ? R * .26 : R * .2, by = y + (big ? R * .5 : R * .58);
    h += '<g class="badge">' + shapeSvg(shape, x, by, bs, art.main) +
      '<text class="num" x="' + x + '" y="' + (by + (shape === 'triangle' ? bs * .22 : shape === 'pentagon' ? -bs * .05 : 0)) + '" font-size="' + (big ? R * .34 : R * .25) + '">' + s.n + '</text></g>';
    return h;
  }

  function tileSvg(t, cls, delay) {
    var sp = N.tileSpaces(t), h = '<g class="tile ' + cls + '"' + (delay != null ? ' style="animation-delay:' + delay + 'ms"' : '') + '>';
    sp.forEach(function (s) { h += '<polygon points="' + hexPoints(1.5 * R * s.c, H * s.r, R * 1.02) + '" fill="#0B0D10"/>'; });
    sp.forEach(function (s) { h += spaceSvg(s); });
    return h + '</g>';
  }

  function networkSvg(net, opt) {
    opt = opt || {};
    var b = N.bounds(net.tiles), pad = .35;
    var vb = [(b.minX - pad) * R, (b.minY - pad) * R, (b.w + pad * 2) * R, (b.h + pad * 2) * R].map(function (v) { return v.toFixed(0); }).join(' ');
    var defs = '<defs><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter>';
    Object.keys(ART).forEach(function (c) {
      defs += '<radialGradient id="g-' + c + '" cx="50%" cy="45%" r="65%"><stop offset="0" stop-color="' + ART[c].mid + '"/><stop offset="1" stop-color="' + ART[c].dark + '"/></radialGradient>';
    });
    defs += '</defs>';
    var body = '';
    net.order.forEach(function (color, i) {
      var t = net.tiles.filter(function (x) { return x.color === color; })[0];
      var cls = '';
      if (opt.step != null) cls = i > opt.step ? 'ghost' : (i === opt.step ? 'latest' : '');
      if (opt.animate && cls !== 'ghost') cls += ' drop';
      body += tileSvg(t, cls, opt.animate ? i * 170 : null);
    });
    return '<svg viewBox="' + vb + '" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Network: ' + net.order.join(', ') + '">' + defs + body + '</svg>';
  }

  function chipIcon(color) {
    return '<svg viewBox="-14 -14 28 28" aria-hidden="true">' + shapeSvg(N.TILES[color].shape, 0, 0, 10, ART[color].main) + '</svg>';
  }

  root.DeckersNetView = { networkSvg: networkSvg, chipIcon: chipIcon, ART: ART };
})(typeof window !== 'undefined' ? window : globalThis);
