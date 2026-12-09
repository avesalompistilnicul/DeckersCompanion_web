/* Deckers Helper: static game data taken from the rulebook (EU web v1.0).
   Pure data, no DOM. Reusable as-is in a native port. */
(function (root) {
  'use strict';

  var COLORS = {
    blue:   { name: 'Blue',   hex: '#2C9BD6', tint: '#C4E1ED', theme: 'Information: move & teleport' },
    green:  { name: 'Green',  hex: '#5DAA3A', tint: '#CCDEBC', theme: 'Cognition: shift & ghost' },
    yellow: { name: 'Yellow', hex: '#F2CE1B', tint: '#F2EEC4', theme: 'Deception: modify Sparks' },
    red:    { name: 'Red',    hex: '#E0402B', tint: '#ECBEBC', theme: 'Destruction: infect' },
    purple: { name: 'Purple', hex: '#B4489E', tint: '#E1C3D7', theme: 'Leadership: joker' }
  };

  var LEVELS = [
    { id: 'copper', name: 'Copper', hex: '#C0703A' },
    { id: 'silver', name: 'Silver', hex: '#A9B1BA' },
    { id: 'gold',   name: 'Gold',   hex: '#E3B21C' },
    { id: 'ghost',  name: 'Mother\u2019s Ghost', hex: '#E3B21C' }
  ];

  /* From the Decker profile cards. start: starting type (Program colour on the entry space). */
  var DECKERS = [
    { id: 'hettie', name: 'Hettie Magnetic', color: 'blue', side: 'Primary', start: 'blue',
      ability: 'When you move from one space to another, you may carry 1 extra Program of any colour or 1 Spark on top of the normal capacity.' },
    { id: 'tokyo',  name: 'Tokyo Black', color: 'blue', side: 'Alternate', start: 'blue',
      ability: 'As an action, pay 2 blue to reposition your current server tile (remove and re-attach) per the setup rules, without disconnecting any other tile.' },
    { id: 'monty',  name: 'Monty Quantum', color: 'green', side: 'Primary', start: 'green',
      ability: 'While your avatar is on a space with a green Program or Installation, you can ghost your action to any space with an Installation, or to any space of a server that has a green Installation.' },
    { id: 'kelly',  name: 'Kelly Nexus', color: 'green', side: 'Alternate', start: 'green', keep: 3,
      ability: 'During your End of Turn step, you may keep up to 3 command cards for your next turn in the same cycle (instead of 1).' },
    { id: 'tilda',  name: 'Tilda Sweet', color: 'yellow', side: 'Primary', start: 'yellow',
      ability: 'Uploading a yellow Program costs you only 2 yellow commands (instead of 3).' },
    { id: 'twins',  name: 'The Techno Twins', color: 'yellow', side: 'Alternate', start: 'yellow',
      ability: 'You control two avatars, both starting on your entry space. When you declare an action, choose which twin performs it; \u201cyour space\u201d means that twin\u2019s space.' },
    { id: 'oshin',  name: 'Oshin Noro', color: 'red', side: 'Primary', start: 'red',
      ability: 'At all times, add +1 to any Infect value on the space where your avatar or ghost is.' },
    { id: 'angel',  name: 'Angel Nitrate', color: 'red', side: 'Alternate', start: 'red',
      ability: 'When any Spark would enter your avatar\u2019s space, you may place it on a space adjacent to your avatar instead.' },
    { id: 'leiko',  name: 'Leiko Mori', color: 'purple', side: 'Primary', start: 'choose',
      ability: 'During setup, choose any basic colour as your starting type for the game. As an action, pay 2 purple to remove 1 Program from any space on your server, then place 1 Program of any colour on that space. She can\u2019t bring purple Programs into play.' },
    { id: 'rupert', name: 'Rupert Stanz', color: 'purple', side: 'Alternate', start: 'purple',
      ability: 'Only you can put purple Programs into play: Upload (pay 3 purple), Modify (pay yellow + purple) or an effect that places a Program. Max 1 purple per space; it can act as any colour in any Decker\u2019s action.' }
  ];

  /* From the SMC cards. spawn: Sparks per Spawn step for [Copper, Silver, Gold], sparks: their colour. */
  var SMCS = [
    { id: 'alpha-moby', name: 'Alpha-Moby', stars: 1, cycles: [1, 1, 1], spawn: [0, 1, 1], sparks: ['black', 'black', 'black'], dice: 'both',
      setup: ['1 black Spark on each space of the purple server.', '1 black Spark on each Decker\u2019s entry space.'],
      rules: [{ when: 'Start of Turn', text: 'The Active Decker places 1 black Spark on their space.' }] },
    { id: 'glom', name: 'Glom', stars: 2, cycles: [1, 1, 1], spawn: [1, 2, 2], sparks: ['black', 'black', 'white'], dice: 'server',
      setup: ['All Programs placed during setup (steps 4e and 5b) are green instead.', '1 black Spark on each even-numbered open space on the network.', '1 black Spark on each space of the purple server that has no Spark.'],
      greenSetup: true,
      rules: [
        { when: 'Spawn', text: 'Don\u2019t roll the black die. Each Spark spawns on the space of the rolled server with the fewest green Programs (including zero); if tied, the lowest-numbered.' },
        { when: 'End of Turn', text: 'On the Active Decker\u2019s server, move all Sparks (one by one) from the lowest-numbered space with any Spark, excluding space 6, one space up.' },
        { when: 'SMC Attack', text: 'Green Programs cannot be removed by any means.' }] },
    { id: 'spider', name: 'Spider', stars: 2, cycles: [1, 1, 1], spawn: [1, 2, 3], sparks: ['black', 'black', 'black'], dice: 'server',
      setup: ['1 black Spark on each space of the purple server.', '1 black Spark on each odd-numbered space of each Decker\u2019s home server.'],
      skipMove: true,
      rules: [
        { when: 'Spawn', text: 'Don\u2019t roll the black die. Each Spark spawns on the space of the rolled server with the fewest Sparks (including zero) and no Guardian; if tied, the lowest-numbered.' },
        { when: 'End of Turn', text: 'The Active Decker removes all Programs and Installations that have at least 1 Spark or Guardian on each adjacent space.' },
        { when: 'Move Sparks', text: 'Skip the Move Sparks step.' }] },
    { id: 'viking', name: 'Viking', stars: 3, cycles: [1, 1, 1], spawn: [1, 2, 2], sparks: ['black', 'black', 'white'], dice: 'both',
      setup: ['1 black Spark on each space 2 and each space 4.', '2 black Sparks on each open space 5.'],
      rules: [
        { when: 'Spawn', text: 'A Spark that would land on a space with no Spark and no Guardian goes to the highest-numbered adjacent space that has a Spark instead (none: it stays; several: 1 Spark on each).' },
        { when: 'Spawn', text: 'Explosions during the Spawn step only place Sparks on odd-numbered adjacent spaces.' }] },
    { id: 'logi', name: 'Logi', stars: 3, cycles: [2, 1, 1], spawn: [1, 2, 2], sparks: ['white', 'white', 'white'], dice: 'none',
      setup: ['2 black Sparks on each closed space on the network.', '1 black Spark on each odd-numbered space of the purple server (this can cause Transformations).'],
      rules: [{ when: 'Spawn', text: 'No dice. Each white Spark spawns on the space of the Active Decker\u2019s server with the fewest red Programs (including zero) and no Guardian; if tied, the highest-numbered.' }] },
    { id: 'sentinel', name: 'Sentinel', stars: 4, cycles: [2, 2, 1], spawn: [1, 2, 2], sparks: ['black', 'black', 'black'], dice: 'black',
      setup: ['2 black Sparks on each open space of the yellow and red servers.', '1 black Spark on each open space of the purple server.'],
      mustWinAll: true,
      rules: [
        { when: 'Always', text: 'If you fail the GOAL of any objective card, you lose immediately.' },
        { when: 'Spawn', text: 'Don\u2019t roll the server die: each Spark spawns on the rolled space of the Active Decker\u2019s server.' },
        { when: 'SMC Attack', text: 'No Infect procedure. First remove all red Programs from each space with a Guardian. Then remove 1 red Program and 1 Spark (your choice of colour) from each space with both, until none is left. Then remove Decker pieces as usual.' }] },
    { id: 'mother', name: 'Mother', stars: 4, cycles: [1, 2, 1], spawn: [1, 2, 2], sparks: ['black', 'black', 'white'], dice: 'both',
      setup: ['1 black Spark on each space of the purple server.', '1 black Spark on each space adjacent to the purple server.', '1 black Spark on each closed space on the network that has no Spark.'],
      rules: [{ when: 'Start of Turn', text: 'The Active Decker places 1 black Spark on their entry space.' }] }
  ];

  /* Upgraded SMC cards: added on top of the chosen SMC. */
  var UPGRADES = [
    { id: '2.0', name: 'Upgrade 2.0', stars: 1, copperExtra: 0 },
    { id: '2.1', name: 'Upgrade 2.1', stars: 2, copperExtra: 1 }
  ];

  /* Rulebook references: page number and highlight box as fractions of the page [x0, y0, x1, y1]. */
  var REFS = {
    network:   { p: 4,  t: 'The Network', box: [0.035, 0.075, 0.965, 0.585] },
    stacking:  { p: 5,  t: 'Stacking Limit', box: [0.505, 0.075, 0.945, 0.318] },
    limited:   { p: 5,  t: 'Limited quantities and placement', box: [0.035, 0.302, 0.492, 0.642] },
    setup:     { p: 6,  t: 'Setup', box: null },
    su1:       { p: 6,  t: '1a\u20131b. Supply, dice and Active Decker', box: [0.035, 0.078, 0.482, 0.218] },
    su1c:      { p: 6,  t: '1c\u20131d. SMC card and Sequence of Play', box: [0.035, 0.214, 0.482, 0.412] },
    su2:       { p: 6,  t: '2. Build the objective deck', box: [0.035, 0.408, 0.482, 0.957] },
    su2f:      { p: 6,  t: '2f\u20132g. Place the objective deck', box: [0.505, 0.078, 0.96, 0.216] },
    su3:       { p: 6,  t: '3. Create the network', box: [0.505, 0.181, 0.96, 0.662] },
    su3first:  { p: 7,  t: 'First game network', box: null },
    su4a:      { p: 6,  t: '4a. Choose a profile', box: [0.488, 0.658, 0.96, 0.908] },
    su4:       { p: 7,  t: '4b\u20134f. Prepare yourself', box: [0.035, 0.078, 0.49, 0.536] },
    su5a:      { p: 7,  t: '5a. SMC setup', box: [0.505, 0.078, 0.96, 0.268] },
    su5b:      { p: 7,  t: '5b. Blue Programs', box: [0.505, 0.274, 0.96, 0.392] },
    su5c:      { p: 7,  t: '5c\u20135d. Upgrade area and first hand', box: [0.505, 0.388, 0.96, 0.54] },
    seq:       { p: 8,  t: 'Sequence of Play', box: [0.035, 0.005, 0.958, 0.41] },
    intel:     { p: 8,  t: '1. Intel Phase', box: [0.035, 0.428, 0.96, 0.995] },
    objective0:{ p: 8,  t: 'Objective card', box: [0.035, 0.775, 0.73, 0.88] },
    activeTok: { p: 8,  t: 'Active Decker token', box: [0.367, 0.872, 0.725, 0.994] },
    command:   { p: 9,  t: '2. Command Phase', box: [0.035, 0.06, 0.492, 0.61] },
    startTurn: { p: 9,  t: '2a. Start of Turn Step', box: [0.035, 0.607, 0.492, 0.828] },
    spawn:     { p: 9,  t: '2b. Spawn Step', box: [0.505, 0.105, 0.962, 0.835] },
    sparks:    { p: 10, t: 'Sparks', box: [0.035, 0.185, 0.49, 0.84] },
    transform: { p: 10, t: 'Transformation', box: [0.52, 0.118, 0.94, 0.32] },
    explosion: { p: 10, t: 'Explosion', box: [0.52, 0.34, 0.94, 0.648] },
    capture:   { p: 10, t: 'Program capturing', box: [0.52, 0.668, 0.94, 0.955] },
    guardians: { p: 11, t: 'Guardians', box: [0.035, 0.113, 0.962, 0.49] },
    action:    { p: 12, t: '2c. Action Step', box: [0.035, 0.113, 0.962, 0.622] },
    keywords:  { p: 13, t: 'Keyword abilities', box: [0.035, 0.062, 0.492, 0.45] },
    perform:   { p: 12, t: 'Performing an action', box: [0.505, 0.118, 0.962, 0.62] },
    upgradeSteps: { p: 16, t: 'To perform an Upgrade action', box: [0.035, 0.39, 0.492, 0.68] },
    improved:  { p: 16, t: 'Improved Upload', box: [0.505, 0.446, 0.962, 0.716] },
    carry:     { p: 17, t: 'Carrying Programs', box: [0.035, 0.494, 0.492, 0.637] },
    remote:    { p: 18, t: 'Remote shifting', box: [0.505, 0.515, 0.962, 0.892] },
    ghostSteps:{ p: 19, t: 'To perform an action with Ghosting', box: [0.035, 0.428, 0.492, 0.815] },
    modifySteps: { p: 20, t: 'Performing the Modify action', box: [0.035, 0.503, 0.488, 0.703] },
    infectTable: { p: 21, t: 'Adjusting Infect and Resistance', box: [0.505, 0.112, 0.962, 0.48] },
    purpleCmd: { p: 22, t: 'Purple as a command', box: [0.035, 0.206, 0.49, 0.58] },
    endTurn:   { p: 13, t: '2d. End of Turn Step', box: [0.035, 0.448, 0.492, 0.638] },
    draw:      { p: 13, t: '2e. Draw Step', box: [0.505, 0.118, 0.962, 0.288] },
    restock:   { p: 13, t: '2f. Restock Step', box: [0.505, 0.286, 0.962, 0.61] },
    smcPhase:  { p: 14, t: '3. SMC Phase', box: [0.035, 0.06, 0.494, 0.168] },
    attack:    { p: 14, t: '3a. SMC Attack Step', box: [0.035, 0.165, 0.494, 0.607] },
    resolve:   { p: 14, t: '3b. Resolve Objective Step', box: [0.035, 0.604, 0.494, 0.958] },
    moveSparks:{ p: 14, t: '3c. Move Sparks Step', box: [0.505, 0.186, 0.962, 0.85] },
    refresh:   { p: 15, t: '4. Refresh Phase', box: [0.035, 0.714, 0.962, 0.962] },
    upgrade:   { p: 16, t: 'Upgrade action', box: [0.035, 0.262, 0.492, 0.68] },
    upload:    { p: 16, t: 'Upload action', box: [0.505, 0.182, 0.962, 0.716] },
    install:   { p: 16, t: 'Install action', box: [0.505, 0.717, 0.962, 0.956] },
    move:      { p: 17, t: 'Move action', box: [0.035, 0.202, 0.492, 0.637] },
    pathways:  { p: 17, t: 'Pathways', box: [0.505, 0.242, 0.962, 0.518] },
    teleport:  { p: 17, t: 'Teleporting', box: [0.505, 0.513, 0.962, 0.75] },
    shift:     { p: 18, t: 'Shift action', box: [0.505, 0.206, 0.962, 0.892] },
    ghost:     { p: 19, t: 'Ghosting', box: [0.035, 0.109, 0.492, 0.815] },
    modify:    { p: 20, t: 'Modify action', box: [0.035, 0.206, 0.488, 0.703] },
    infect:    { p: 21, t: 'Infect action', box: [0.035, 0.206, 0.962, 0.592] },
    purple:    { p: 22, t: 'Purple abilities', box: [0.035, 0.206, 0.962, 0.672] },
    tips:      { p: 22, t: 'Final notes for new players', box: [0.035, 0.7, 0.962, 0.96] },
    smcs:      { p: 24, t: 'Clarifications on SMCs', box: null },
    deckers:   { p: 25, t: 'Deckers and their special abilities', box: null },
    objectives:{ p: 26, t: 'Clarifications on objective cards', box: null }
  };

  // Steps of each phase. refs point into REFS.
  var PHASE_STEPS = {
    setup: [
      { id: 'stage', who: 'Table', label: 'Set the stage', hint: 'Both drawer boxes as the supply, all 3 dice in reach. Give the Active Decker token to a random player.', refs: ['su1'] },
      { id: 'smccard', who: 'Table', label: 'SMC card', hint: 'Place the SMC card and the Sequence of Play aid next to it.', refs: ['su1c'] },
      { id: 'objectives', who: 'Table', label: 'Objective deck', hint: '', refs: ['su2', 'su2f'] },
      { id: 'network', who: 'Everyone', label: 'Create the network', hint: '', refs: ['su3', 'su3first', 'network'] },
      { id: 'profiles', who: 'Everyone', label: 'Profiles, decks and avatars', hint: '', refs: ['su4a', 'su4'] },
      { id: 'smcsetup', who: 'SMC', label: 'SMC setup', hint: '', refs: ['su5a'] },
      { id: 'blue', who: 'Table', label: 'Blue Programs', hint: '', refs: ['su5b'] },
      { id: 'cards', who: 'Everyone', label: 'Upgrade area and hands', hint: 'Shuffle all advanced cards into the upgrade deck and lay out 4 face up. Each Decker draws 5.', refs: ['su5c'] }
    ],
    intel: [
      { id: 'smc', who: 'Everyone',  label: 'Read the SMC card', hint: 'Its special rules apply all game.', refs: ['intel'] },
      { id: 'obj', who: 'Everyone',  label: 'Check the objective', hint: 'Top card of the objective deck: read the GOAL, do its SETUP, note its RULES. Read the fronts of the later objectives too, to plan ahead.', refs: ['objective0', 'objectives'] },
      { id: 'first', who: 'Active Decker', label: 'Who goes first?', hint: 'The Active Decker keeps the token or passes it. Tap the Decker who takes the first turn.', refs: ['activeTok'] }
    ],
    command: [
      { id: 'start', who: 'Active Decker',   k: 'a', short: 'Start', label: 'Resolve Start of Turn effects', hint: 'Resolve Start of Turn effects on the SMC card, objective card and your profile, in the order you choose.', refs: ['startTurn'] },
      { id: 'spawn', who: 'SMC',   k: 'b', short: 'Spawn', label: 'Spawn new Sparks', hint: 'The SMC spawns new Sparks, one at a time. After each one, check for Transformation and Explosion.', refs: ['spawn', 'transform', 'explosion'] },
      { id: 'action', who: 'Active Decker',  k: 'c', short: 'Actions', label: 'Perform actions by playing cards', hint: 'Perform as many actions as you want, in any order, one at a time. Overpaid commands are lost.', refs: ['action', 'keywords'] },
      { id: 'end', who: 'Active Decker',     k: 'd', short: 'End', label: 'Resolve End of Turn effects', hint: 'Discard your hand, then resolve End of Turn effects.', refs: ['endTurn'] },
      { id: 'draw', who: 'Active Decker',    k: 'e', short: 'Draw', label: 'Draw 5 cards', hint: 'Draw 5 cards from your command deck.', refs: ['draw'] },
      { id: 'restock', who: 'Table', k: 'f', short: 'Restock', label: 'Restock the upgrade area', hint: 'Refill the upgrade area to 4 cards.', refs: ['restock'] }
    ],
    smc: [
      { id: 'attack', who: 'SMC', k: 'a', short: 'Attack', label: 'SMC Attack', hint: 'Every space with a red Program and SMC pieces battles to the death (Infect procedure, no paid commands). Then Guardians remove all Decker pieces in their space and Sparks remove Programs.', refs: ['attack', 'infect'] },
      { id: 'objective', who: 'Everyone', k: 'b', short: 'Objective', label: 'Resolve the objective', hint: 'Did you fulfil the GOAL? Flip the card, turn SUCCESS or FAIL to the top and follow it in order.', refs: ['resolve'] },
      { id: 'move', who: 'SMC', k: 'c', short: 'Move Sparks', label: 'Move Sparks', hint: 'Follow the arrows on the objective card, one by one from left to right.', refs: ['moveSparks'] }
    ],
    refresh: [
      { id: 'discard', who: 'Table', label: 'Discard the objective', hint: 'Reveal the next one, but don\u2019t do its SETUP yet.', refs: ['refresh'] },
      { id: 'upgrade', who: 'Everyone', label: 'Refresh the upgrade area?', hint: 'Optional, all or nothing: put the 4 cards under the upgrade deck and deal 4 new ones.', refs: ['refresh'] },
      { id: 'shuffle', who: 'Everyone', label: 'Shuffle your decks', hint: 'Each Decker shuffles their 15-card discard pile into a new deck.', refs: ['refresh'] },
      { id: 'draw', who: 'Everyone', label: 'Draw 5', hint: 'Each Decker draws 5 cards.', refs: ['refresh'] }
    ]
  };

  var PHASES = [
    { id: 'setup', blurb: 'Set up the table, step by step.', n: 0, name: 'Setup', ref: 'setup' },
    { id: 'intel', blurb: 'Read the SMC and the objective, then decide who starts.', n: 1, name: 'Intel', ref: 'intel' },
    { id: 'command', blurb: '3 turns per Decker, in any order. Each turn runs a to f.', n: 2, name: 'Command', ref: 'command' },
    { id: 'smc', blurb: 'The SMC strikes back, the objective resolves, Sparks move.', n: 3, name: 'SMC', ref: 'smcPhase' },
    { id: 'refresh', blurb: 'Clean up and get ready for the next cycle.', n: 4, name: 'Refresh', ref: 'refresh' }
  ];

  var ACTIONS = [
    { color: 'std',    name: 'Upgrade', cost: 'card cost', ref: 'upgrade', text: 'Take a card from the upgrade area into your hand. Sacrifice 1 of the cards you played.' },
    { color: 'std',    name: 'Upload',  cost: '3 of one colour', ref: 'upload', text: 'Place 1 Program of that colour on your space, if it has no Sparks or Guardians. A red or yellow Installation makes it 1 command each, even with Sparks.' },
    { color: 'std',    name: 'Install', cost: '1 of the colour', ref: 'install', text: 'Turn 3 Programs of that colour on your space into 1 Installation, if it has no Sparks or Guardians.' },
    { color: 'blue',   name: 'Move',    cost: '1+ blue', ref: 'move', text: '1 space per command, carrying up to 3 Programs of one colour. Pathways are free. A blue Installation lets you teleport.' },
    { color: 'green',  name: 'Shift',   cost: '1+ green', ref: 'shift', text: 'Push 1 Program or Spark to an adjacent space per command, from your space or any space with green.' },
    { color: 'green',  name: 'Ghosting', cost: 'free', ref: 'ghost', text: 'On a green Installation, do any action from another space of your server using your ghost token.' },
    { color: 'yellow', name: 'Modify',  cost: '1 yellow + 1 any', ref: 'modify', text: 'Needs more yellow Programs than Sparks on your space (equal is enough with a yellow Installation on the server). A Spark becomes a Program of the extra command\u2019s colour.' },
    { color: 'red',    name: 'Infect',  cost: '1+ red', ref: 'infect', text: 'Needs a red Program on your space. Red die + bonuses vs black die + resistance. Higher wins and clears all SMC pieces; otherwise lose 1 red Program.' },
    { color: 'purple', name: 'Purple',  cost: '3 any = 1', ref: 'purple', text: 'A purple command counts as any colour. Purple Programs act as any colour; only Rupert Stanz can bring them in.' }
  ];

  /* Step-by-step guides for the Action step. Every action uses the general procedure:
     declare, pay with cards played as one set, perform, discard (p. 12). */
  var ACTION_GUIDES = [
    { id: 'upgrade', name: 'Upgrade', color: 'std', cost: 'Card cost', refs: ['upgrade'],
      need: ['A card you want in the upgrade area.'],
      steps: [
        { t: 'Pick a card from the upgrade area.', ref: 'upgradeSteps' },
        { t: 'Play cards whose commands match or beat its cost (top right of the card). Extra commands are lost.', ref: 'upgradeSteps' },
        { t: 'Take the new card into your hand. You can use it right away.', ref: 'upgradeSteps' },
        { t: 'Sacrifice 1 played card: a basic card leaves the game, an advanced card goes face up into the upgrade area.', ref: 'upgradeSteps' },
        { t: 'Discard the other played cards. The upgrade area refills at Restock.', ref: 'restock' }
      ] },
    { id: 'upload', name: 'Upload', color: 'std', cost: '3 of one colour', refs: ['upload', 'improved'],
      need: ['No Sparks or Guardians on your space (unless a red or yellow Installation is there).', 'A Program of that colour left in the supply. Purple: Rupert Stanz only.'],
      steps: [
        { t: 'Pay 3 commands of the same colour.', ref: 'upload' },
        { t: 'Place 1 Program of that colour on your space.', ref: 'upload' },
        { t: 'Check the stacking limit: max 3 per colour, 1 purple.', ref: 'stacking' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ],
      tip: 'Red or yellow Installation on your space: 1 command per Program of that colour, several in one action, even with Sparks there.' },
    { id: 'install', name: 'Install', color: 'std', cost: '1 of the colour', refs: ['install'],
      need: ['3 Programs of that colour on your space.', 'No Sparks or Guardians on your space, and no Installation yet.', 'An Installation of that colour left in the supply.'],
      steps: [
        { t: 'Pay 1 command of the Programs\u2019 colour.', ref: 'install' },
        { t: 'Remove the 3 Programs from your space.', ref: 'install' },
        { t: 'Place 1 Installation of that colour there.', ref: 'install' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ] },
    { id: 'move', name: 'Move', color: 'blue', cost: '1+ blue', refs: ['move', 'pathways', 'teleport'],
      need: [],
      steps: [
        { t: 'Pay any number of blue commands: 1 movement point each.', ref: 'move' },
        { t: 'Spend 1 point per step to an adjacent space. Avatars can\u2019t enter a white Guardian\u2019s space.', ref: 'move' },
        { t: 'Carry up to 3 Programs of one colour (or 1 purple); pick up and drop off along the way.', ref: 'carry' },
        { t: 'Stacking applies at every step: a 4th Program of a colour entering a space goes back to the supply.', ref: 'stacking' },
        { t: 'Pathways are free: moving between adjacent spaces that both have blue pieces costs nothing. A blue Program you are carrying doesn\u2019t count for Pathways.', ref: 'pathways' },
        { t: 'On a blue Installation you may teleport to any space (free if it has blue pieces).', ref: 'teleport' },
        { t: 'Unspent points are lost. Discard the played cards.', ref: 'move' }
      ] },
    { id: 'shift', name: 'Shift', color: 'green', cost: '1+ green', refs: ['shift', 'remote'],
      need: ['Programs or Sparks to push (Guardians can\u2019t be shifted).'],
      steps: [
        { t: 'Pay any number of green commands: 1 push each.', ref: 'shift' },
        { t: 'For each push, pick 1 Program or Spark on your space, or on any space with a green Program or Installation.', ref: 'remote' },
        { t: 'Push it to an adjacent space. Check stacking and Spark effects after every push.', ref: 'shift' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ] },
    { id: 'ghost', name: 'Ghost an action', color: 'green', cost: 'Free', refs: ['ghost', 'ghostSteps'],
      need: ['Your avatar is on a space with a green Installation.'],
      steps: [
        { t: 'Declare the action you want to ghost.', ref: 'ghostSteps' },
        { t: 'Place your ghost token on any space of your current server.', ref: 'ghostSteps' },
        { t: 'Pay and perform the action from the ghost: \u201cyour space\u201d now means the ghost\u2019s space.', ref: 'ghostSteps' },
        { t: 'Remove the ghost token.', ref: 'ghostSteps' }
      ],
      tip: 'Ghosts can enter white Guardian spaces, so you can Infect them.' },
    { id: 'modify', name: 'Modify', color: 'yellow', cost: '1 yellow + 1 any', refs: ['modify', 'modifySteps'],
      need: ['At least 1 yellow Program and 1 Spark on your space.', 'More yellow Programs than Sparks there (equal is enough if a yellow Installation is anywhere on this server).', 'The new colour left in the supply. Purple: Rupert Stanz only.'],
      steps: [
        { t: 'Pay 1 yellow command plus 1 more command of any colour.', ref: 'modifySteps' },
        { t: 'Remove 1 Spark and 1 yellow Program from your space.', ref: 'modifySteps' },
        { t: 'Place 1 Program of the extra command\u2019s colour. Check the stacking limit.', ref: 'modifySteps' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ] },
    { id: 'infect', name: 'Infect', color: 'red', cost: '1+ red', refs: ['infect', 'infectTable'],
      need: ['At least 1 red Program on your space.'],
      steps: [
        { t: 'Pay as many red commands as you like (at least 1).', ref: 'infect' },
        { t: 'Roll the red die (Infect) and the black die (Resistance).', ref: 'infect' },
        { t: 'Infect +1 per red command paid, +1 per red Program here, +4 for a red Installation here, +1 per red Installation next door.', ref: 'infectTable' },
        { t: 'Resistance +1 per Spark here, +4 for a Guardian here, +1 per Guardian next door.', ref: 'infectTable' },
        { t: 'Infect higher: remove all Sparks and Guardians here. Tie or lower: remove 1 red Program.', ref: 'infect' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ] },
    { id: 'tokyo', name: 'Move server tile', color: 'blue', cost: '2 blue', refs: ['su3', 'deckers'], only: 'tokyo',
      need: ['Tokyo Black (avatar or ghost) is on the tile to move.'],
      steps: [
        { t: 'Pay 2 blue commands.', ref: 'deckers' },
        { t: 'Remove the server tile you are on and re-attach it: at least 2 spaces touching, numbers facing the same way.', ref: 'su3' },
        { t: 'No other tile may end up disconnected from the network.', ref: 'deckers' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ] },
    { id: 'leiko', name: 'Swap a Program', color: 'purple', cost: '2 purple', refs: ['deckers'], only: 'leiko',
      need: ['A Program on any space of Leiko\u2019s current server.'],
      steps: [
        { t: 'Pay 2 purple commands (3 of any colour make 1 purple).', ref: 'purpleCmd' },
        { t: 'Remove 1 Program from any space on your current server.', ref: 'deckers' },
        { t: 'Place 1 Program of any colour (not purple) on that same space.', ref: 'deckers' },
        { t: 'Discard the played cards.', ref: 'perform' }
      ] },
    { id: 'keyword', name: 'Card ability', color: 'purple', cost: 'Instead of commands', refs: ['keywords'],
      need: [],
      steps: [
        { t: 'Execute: discard the card to apply its Execute effect (no commands).', ref: 'keywords' },
        { t: 'Reveal: show the card, apply the effect, keep it in hand. Once per card per turn.', ref: 'keywords' },
        { t: 'Interrupt: play it when the card says, even on another Decker\u2019s turn.', ref: 'keywords' }
      ] }
  ];


  /* From the Commands & Actions reference card: cost, condition, effect. */
  var COMMANDS = [
    { group: 'Any colour', color: 'std', id: 'upload', desc: 'The main way to put new Programs onto the network.', tile: 'Build: pay 3 of a colour to place that Program on your space.', name: 'Upload', cost: '3 commands of one colour', ref: 'upload',
      conds: ['No Sparks and no Guardians on your space.', 'A Program of that colour is left in the supply.', 'Purple Programs: Rupert Stanz only.'],
      effect: 'Place 1 Program of the paid colour on your space.',
      extra: 'Red or yellow Installation on your space: each command of that colour uploads 1 Program of that colour (several in one action), even with Sparks or Guardians on your space.' },
    { group: 'Any colour', color: 'std', id: 'install', desc: 'Turn 3 of your Programs into a more powerful Installation of the same colour.', tile: 'Fortify: 3 Programs on your space become 1 Installation.', name: 'Install', cost: '1 command of the Programs’ colour', ref: 'install',
      conds: ['3 Programs of that colour on your space.', 'No Sparks and no Guardians on your space.', 'No Installation on your space yet (max 1 per space).', 'An Installation of that colour is left in the supply.'],
      effect: 'Remove the 3 Programs from your space and place 1 Installation of that colour there.' },
    { group: 'Any colour', color: 'std', id: 'upgrade', desc: 'Improve your deck by swapping a card for an advanced card from the upgrade area. Your deck always stays at 15 cards.', tile: 'Improve your deck: buy a card into your hand, sacrifice one you paid with.', name: 'Upgrade', cost: 'the card’s cost (top right)', ref: 'upgrade',
      conds: ['The card is face up in the upgrade area.'],
      effect: 'Take the card into your hand (usable right away). Sacrifice 1 of the cards you played: a basic card leaves the game, an advanced card goes face up into the upgrade area. Discard the rest.' },
    { group: 'Any colour', color: 'std', id: 'keyword', desc: 'Use an advanced card’s own ability instead of its commands.', tile: 'Special move: use a card’s printed ability instead of its commands.', name: 'Execute', cost: 'the card itself', ref: 'keywords',
      conds: ['The card has an EXECUTE (or REVEAL / INTERRUPT) ability.'],
      effect: 'Do what the card says instead of using its commands, then discard it (Reveal: keep it in hand).' },
    { group: 'Blue', color: 'blue', id: 'move', desc: 'Blue is information: move through the network, carry your Programs and teleport.', tile: 'Navigate: step 1 space per blue, carrying up to 3 Programs.', name: 'Move', cost: '1+ blue; 1 movement point each', ref: 'move',
      conds: ['Avatars can’t enter a space with a white Guardian (your ghost can).'],
      effect: 'Spend 1 point to step to an adjacent space. Carry up to 3 Programs of one colour (or 1 purple), picking up and dropping off along the way. Never Sparks.',
      extra: 'Pathways: stepping between two adjacent spaces that both have a blue Program or blue Installation costs nothing. Teleport: from a space with a blue Installation, move to any space on the network (free if it has blue pieces).' },
    { group: 'Green', color: 'green', id: 'shift', desc: 'Green is cognition: push Programs and Sparks to other spaces, even from afar.', tile: 'Control from afar: push 1 Program or Spark per green to a neighbour.', name: 'Shift', cost: '1+ green; 1 push each', ref: 'shift',
      conds: ['The piece is a Program or a Spark (Guardians and Installations can’t be shifted).', 'It is on your space, or on any space on the network that has a green Program or green Installation.'],
      effect: 'Push it to an adjacent space. Check the stacking limit after every push.' },
    { group: 'Green', color: 'green', id: 'ghost', desc: 'Green also lets you act from a distance: perform actions as if you stood elsewhere on your server.', tile: 'Project yourself: on a green Installation, act from any space of your server.', name: 'Ghosting', cost: 'free (pay only for the action)', ref: 'ghost',
      conds: ['Your avatar stands on a space with a green Installation.'],
      effect: 'Put your ghost token on any space of the server your avatar is on and do one action from there: “your space” becomes the ghost’s space. Then remove the ghost.' },
    { group: 'Yellow', color: 'yellow', id: 'modify', desc: 'Yellow is deception: turn the SMC’s Sparks into your own Programs.', tile: 'Deceive: swap a yellow Program and a Spark for a Program of your choice.', name: 'Modify', cost: '1 yellow + 1 command of any colour', ref: 'modify',
      conds: ['Your space has at least 1 yellow Program and at least 1 Spark.', 'Your space has more yellow Programs than Sparks. If a yellow Installation is on any space of this server, equal is enough.', 'The new colour is left in the supply (purple: Rupert Stanz only).', 'Guardians can’t be modified.'],
      effect: 'Remove 1 yellow Program and 1 Spark from your space and place 1 Program of the second command’s colour there.' },
    { group: 'Red', color: 'red', id: 'infect', desc: 'Red is destruction: attack Sparks and Guardians with the dice. The more red you bring, the stronger the attack.', tile: 'Destroy: roll against the SMC; win to wipe all Sparks and Guardians here.', name: 'Infect', cost: '1+ red', ref: 'infect',
      conds: ['At least 1 red Program on your space.'],
      effect: 'Roll the red die (Infect) and the black die (Resistance). Higher Infect: remove all Sparks and Guardians from your space. Tie or lower: remove 1 red Program from your space.',
      extra: 'Infect +1 per red command paid, +1 per red Program on your space, +4 for a red Installation on your space, +1 per red Installation on each adjacent space. Resistance +1 per Spark on your space, +4 for a Guardian on your space, +1 per Guardian on each adjacent space.' }
  ];

  /* From the Decker Pieces / SMC Pieces reference card. */
  var DECKER_PIECES = [
    { color: 'blue',   program: 'Form Pathways for free movement.', install: 'Forms Pathways. Teleport from here to any space.', ref: 'pathways' },
    { color: 'green',  program: 'Shift from their spaces.', install: 'Ghost any action onto any space of the same server.', ref: 'remote' },
    { color: 'yellow', program: 'Modify Sparks into Programs.', install: 'Cheaper yellow Upload, even on Sparks/Guardians. Modify bonus.', ref: 'modify' },
    { color: 'red',    program: 'Remove Sparks (Infect).', install: 'Cheaper red Upload, even on Sparks/Guardians. Infect bonus.', ref: 'infect' }
  ];
  var SMC_PIECES = [
    { id: 'all', title: 'Sparks and Guardians', ref: 'sparks', text: 'Prevent Upload and Install. Add to the black die in Infect. Attack automatically in the SMC phase.' },
    { id: 'one', title: 'One at a time', ref: 'spawn', text: 'Always place or move Sparks one at a time, checking after each one.' },
    { id: 'transform', title: 'Transform', ref: 'transform', text: '3 Sparks in a space: remove all pieces there and place a Guardian (white if any Spark was white).' },
    { id: 'explosion', title: 'Explosion', ref: 'explosion', text: 'A Spark entering a Guardian’s space is removed; then 1 Spark of its colour goes on every adjacent space, in any order.' },
    { id: 'capture', title: 'White Sparks', ref: 'capture', text: 'Capture: stack on 1 Program, which becomes useless. Still a Spark.' },
    { id: 'guardians', title: 'White Guardians', ref: 'guardians', text: 'Deny entering: avatars can’t, ghosts can. Relocate an avatar to a random space if needed.' },
    { id: 'limited', title: 'Running out', ref: 'limited', text: 'Must place a Spark or Guardian and none are left? You lose at once.' }
  ];

  /* Pop-up explanations for key terms (Transformation, Explosion). */
  var TERMS = {
    transform: { name: 'Transformation', ref: 'transform',
      what: 'The instant a third Spark enters the same space, the 3 Sparks turn into a Guardian.',
      check: ['After placing (or moving) each Spark, count the Sparks on that space.', 'Fewer than 3? Nothing happens.', '3 Sparks? Transformation happens right away.'],
      steps: ['Place 1 Guardian on that space: black, or white if at least 1 of the 3 Sparks was white.', 'Remove every other piece from that space: the Sparks and all Decker pieces (Programs, Installations, captured Programs).', 'If the new Guardian is white and your avatar is there, relocate your avatar to a random space (roll the dice).'],
      tip: 'Two Sparks on a space are a warning sign: the next Spark there makes a Guardian.' },
    explosion: { name: 'Explosion', ref: 'explosion',
      what: 'The instant a Spark enters a space that already has a Guardian, it explodes instead of staying.',
      check: ['When placing or moving a Spark onto a space, look: is there a Guardian on that space?', 'No Guardian: the Spark goes on that space (then check for Transformation).', 'Guardian: Explosion (see below).'],
      steps: ['Remove that Spark.', 'Place 1 Spark of the same colour as the removed one on every adjacent space, in any order you like (white explodes into white, whatever the Guardian’s colour).', 'Check each new Spark the same way: one that lands on a space with a Guardian explodes too (a chain explosion), and one that is the third Spark on its space transforms.'],
      tip: 'Two Guardians next to each other can set off a chain explosion. During Move Sparks, Sparks skip over Guardians instead of exploding.' }
  };

  /* Easy-to-forget rules: from the rulebook's reminders and appendix, the designer's rules teach (with his errata)
     and mistakes seen in a solo playthrough. Grouped by moment of play. */
  var FORGET = [
    { group: 'Every turn', items: [
      { t: 'Start of Turn and Spawn come first', d: 'Resolve Start of Turn effects (SMC card, objective, your profile), then spawn Sparks, and only then play cards.', ref: 'startTurn' },
      { t: 'Skip Spawn only once', d: 'Only the very first turn of the whole game skips the Spawn step, not the first turn of each cycle.', ref: 'spawn' },
      { t: 'Alpha-Moby’s Start of Turn Spark', d: 'Even in Copper, when nothing spawns, Alpha-Moby still places 1 Spark on the Active Decker’s space every turn.', ref: 'smcs' },
      { t: 'End of Turn before drawing', d: 'Discard down to 1 kept card, resolve End of Turn effects (often from the objective), then draw 5.', ref: 'endTurn' },
      { t: 'Third turn: no card is kept', d: 'Your deck is empty after 3 turns, so cards left in hand on your third turn are wasted.', ref: 'endTurn' },
      { t: 'The upgrade area refills at Restock', d: 'Buying a card leaves a gap until the Restock step at the end of your turn.', ref: 'restock' }
    ] },
    { group: 'Actions and cards', items: [
      { t: 'Always 15 cards', d: 'Every Upgrade sacrifices 1 of the cards you paid with. Basic cards leave the game; advanced cards go back to the upgrade area.', ref: 'upgradeSteps' },
      { t: 'Any 3 commands = 1 purple', d: 'Three commands of any colours make a purple command, which counts as any colour.', ref: 'purpleCmd' },
      { t: 'Overpaid commands are lost', d: 'Each action is paid with its own set of cards. Extras don’t carry over to the next action.', ref: 'perform' },
      { t: 'Execute replaces the commands', d: 'Playing a card for its Execute effect means you don’t get its commands.', ref: 'keywords' },
      { t: 'No Upload or Install on Sparks or Guardians', d: 'Clear the space first. Exception: a red or yellow Installation there lets you upload its colour anyway, 1 command each.', ref: 'improved' },
      { t: 'Pathways still need a Move action', d: 'Free movement only happens inside a Move action, so you must pay at least 1 blue command.', ref: 'pathways' },
      { t: 'Carried blue Programs aren’t a Pathway', d: 'A blue Program you are carrying doesn’t make the step free.', ref: 'pathways' },
      { t: 'Stacking while carrying', d: 'Max 3 Programs per colour (1 purple) and 1 Installation per space at every step. Extra pieces go back to the supply.', ref: 'stacking' },
      { t: 'Ties lose', d: 'In Infect and in the SMC Attack, a tie counts as a loss for you: remove 1 red Program.', ref: 'infect' },
      { t: 'Ghosting is free', d: 'It isn’t an action. On a green Installation you may ghost every action you take, each time to a different space of that server.', ref: 'ghostSteps' }
    ] },
    { group: 'Sparks and Guardians', items: [
      { t: 'One Spark at a time', d: 'Place or move Sparks one by one and check Transformation and Explosion after each one.', ref: 'spawn' },
      { t: 'A Guardian wipes its space', d: 'When 3 Sparks transform, every other piece on that space is removed, Installations included.', ref: 'transform' },
      { t: 'No Explosions when moving Sparks', d: 'In the Move Sparks step, Sparks skip over a Guardian to the next space.', ref: 'moveSparks' },
      { t: 'Move Sparks: one space per arrow', d: 'Up arrow: the lowest-numbered space with Sparks moves up 1. Down arrow: the highest moves down 1.', ref: 'moveSparks' },
      { t: 'White Sparks capture', d: 'A white Spark takes 1 Program on its space. If the Spark is removed, the captured Program goes with it.', ref: 'capture' },
      { t: 'White Guardians move you', d: 'Your avatar can’t stay on a space with a white Guardian: relocate it to a random space (roll the dice).', ref: 'guardians' },
      { t: 'SMC Attack hits more than red', d: 'Sparks also remove all your other Programs on their space; Guardians remove Installations too.', ref: 'attack' },
      { t: 'Running out loses at once', d: 'Need to place a Spark or Guardian and none are left? You lose immediately (25 Sparks, 5 Guardians).', ref: 'limited' }
    ] },
    { group: 'Cycles and winning', items: [
      { t: 'Only the final objective is mandatory', d: 'Copper and Silver can fail. With an upgrade, the final card is Mother’s Ghost (Sentinel: every objective must succeed).', ref: 'objectives' },
      { t: 'Read ahead', d: 'Read the fronts of the later objectives too and plan for them. While learning, peeking at the backs is fine.', ref: 'objective0' },
      { t: 'Refresh is all or nothing', d: 'You refresh all 4 upgrade cards or none of them.', ref: 'refresh' },
      { t: 'Next objective: no SETUP yet', d: 'In Refresh, reveal the next objective but do its SETUP at the start of the next Intel phase.', ref: 'refresh' }
    ] }
  ];
  var LIMITS = 'Max per space: 3 Programs of each colour (only 1 purple) and 1 Installation. 3 commands of any colours = 1 purple = any command.';

  var REMINDERS = [
    { ref: 'stacking',  title: 'Stacking limit', text: 'Max 3 Programs of each colour (1 purple) and 1 Installation per space. The excess goes back to the supply.' },
    { ref: 'transform', title: 'Transformation', text: '3 Sparks in one space become a Guardian (white if any Spark was white). It removes everything else in the space.' },
    { ref: 'explosion', title: 'Explosion', text: 'A Spark entering a Guardian\u2019s space is removed and puts 1 Spark of its colour on every adjacent space.' },
    { ref: 'capture',   title: 'White Sparks', text: 'They capture one Program in their space. The captured Program no longer counts.' },
    { ref: 'guardians', title: 'White Guardians', text: 'Avatars can\u2019t enter or stay in their space; ghosts can.' },
    { ref: 'limited',   title: 'Running out', text: 'If you must place a Spark or Guardian and none are left, you lose immediately.' },
    { ref: 'tips',      title: 'Easy to forget', text: 'No Upload or Install on spaces with SMC pieces. Start of Turn and Spawn come before your actions. You always own 15 cards.' }
  ];

  root.DeckersData = {
    COLORS: COLORS, LEVELS: LEVELS, DECKERS: DECKERS, SMCS: SMCS, UPGRADES: UPGRADES,
    ACTION_GUIDES: ACTION_GUIDES, REFS: REFS, PHASES: PHASES, PHASE_STEPS: PHASE_STEPS, ACTIONS: ACTIONS, REMINDERS: REMINDERS,
    COMMANDS: COMMANDS, TERMS: TERMS, FORGET: FORGET, DECKER_PIECES: DECKER_PIECES, SMC_PIECES: SMC_PIECES, LIMITS: LIMITS
  };
})(typeof window !== 'undefined' ? window : globalThis);
