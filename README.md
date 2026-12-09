# Deckers Companion (web)

A table-side helper for the **Deckers** board game, mainly for solo play. It walks you through setup (including a server-network randomizer), then every cycle's Intel, Command, SMC and Refresh phases, one tick card at a time. Every step has a "?" that opens the rulebook page with the rule highlighted.

**Play it:** https://avesalompistilnicul.github.io/DeckersCompanion_web/

Works on laptop, iPad and iPhone. Your game and game log are saved in your browser only.

## Features
- New game, Continue game, Log a game, Manual, Easy-to-forget rules, Icon legend.
- Command phase action picker with precise conditions, costs and how-to steps.
- Tappable game icons and key terms (Transformation, Explosion) that explain themselves.
- "Mark all steps done" for experienced players.

## Files
- `index.html`: open it straight from disk or from GitHub Pages; no build step.
- `js/data.js`: game data from the rulebook. `js/icons-data.js`: the icon legend (from `assets/icons/icons.json`).
- `js/logic.js`: turn and cycle flow as pure functions, no DOM.
- `js/network.js`, `js/netview.js`: server randomizer rules and SVG drawing.
- `js/app.js`, `css/app.css`, `css/cyber.css`: the UI and its cyberpunk theme.
- `assets/`: art and icons from the rulebook, rulebook page images.

See `BACKLOG.md` for parked features.

Unofficial fan-made helper. Deckers, its rulebook and its art belong to their publisher and designer.
