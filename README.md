# Tidebound Duels

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/tiars837/card-game-18-dec/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/tiars837/card-game-18-dec/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card duel for the make.fun best-card-game bounty. You are the
Tidebound, facing the Reef Warden across a brass-trimmed reef table.
Twenty-four hearts each, mana that grows with the tide, and a 24-card pool
across four suits told apart by colour and shape: Ember ▲ burns, Tide ●
draws, Grove ◆ endures, Gale ✦ strikes first.

Keywords make every hand a decision: **Swift** creatures attack the turn
they land, **Guard** must be felled before anything behind it, **Tidecall**
draws a card, and **Surge** grows stronger each time it survives a hit.
The Warden plays greedily and readably — biggest summon first, bolts saved
for your strongest creature, favourable trades before going face — so its
plan can be seen coming and countered.

## Play

Serve `game/` with any static HTTP server and open `index.html`:

```sh
python3 -m http.server -d game 8080
```

Click a glowing card to play it, click a ready creature then a target to
attack, Space ends your turn. No network requests, no build step, no
libraries — plain HTML, CSS and ES modules, with synthesized WebAudio
table sounds.

## Layout

- `game/index.html` — title, battle and end screens
- `game/cards.js` — the card pool and deck building
- `game/engine.js` — duel rules and the Reef Warden's brain
- `game/render.js` — DOM rendering, card faces, floating damage
- `game/audio.js` — synthesized sound effects
- `game/style.css` — the reef table look
- `game/main.js` — boot, input and turn flow
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — renders of the game itself (title, duel, victory, defeat)

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed; see `LICENSE`.
