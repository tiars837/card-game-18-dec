// cards.js — the Tidebound card pool: four suits, each told apart by
// colour AND shape. Ember ▲ burns, Tide ● draws, Grove ◆ endures,
// Gale ✦ strikes first. Every card is an original design.

export const SUITS = {
  ember: { glyph: '▲', label: 'Ember', color: '#e4572e', dark: '#7c2d12' },
  tide:  { glyph: '●', label: 'Tide',  color: '#2e86e4', dark: '#123a63' },
  grove: { glyph: '◆', label: 'Grove', color: '#3fa34d', dark: '#17451f' },
  gale:  { glyph: '✦', label: 'Gale',  color: '#9b5de5', dark: '#3d1d63' },
};

// kind: 'creature' | 'spell'
// keywords: swift (attacks the turn it lands), guard (enemies must
// attack it first), tidecall (draw a card when played),
// surge (gains +1 attack each time it survives a hit)
// spell effects: bolt (damage any target), mend (heal your hero),
// insight (draw cards), rally (your creatures gain attack)
export const CARD_POOL = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    suit: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, keywords: ['swift'],    art: '👺', text: 'Swift. First spark of the fire.' },
  { id: 'ember-hound',   name: 'Ember Hound',   suit: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, keywords: [],           art: '🐺', text: 'It fetches only ashes.' },
  { id: 'magma-brute',   name: 'Magma Brute',   suit: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 4, keywords: [],           art: '🌋', text: 'Slow, and entirely on fire.' },
  { id: 'ash-phoenix',   name: 'Ash Phoenix',   suit: 'ember', kind: 'creature', cost: 6, atk: 6, hp: 5, keywords: ['swift'],    art: '🔥', text: 'Swift. Death is a rehearsal.' },
  { id: 'flame-lash',    name: 'Flame Lash',    suit: 'ember', kind: 'spell',    cost: 2, effect: 'bolt', amount: 3, art: '☄️', text: 'Deal 3 damage to any target.' },
  { id: 'pyre-blast',    name: 'Pyre Blast',    suit: 'ember', kind: 'spell',    cost: 4, effect: 'bolt', amount: 5, art: '💥', text: 'Deal 5 damage to any target.' },

  { id: 'tidecaller',    name: 'Tidecaller',    suit: 'tide',  kind: 'creature', cost: 2, atk: 1, hp: 3, keywords: ['tidecall'], art: '🧜', text: 'Tidecall: draw a card.' },
  { id: 'reef-serpent',  name: 'Reef Serpent',  suit: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 4, keywords: [],           art: '🐍', text: 'The reef remembers every ship.' },
  { id: 'pearl-guardian',name: 'Pearl Guardian',suit: 'tide',  kind: 'creature', cost: 4, atk: 2, hp: 7, keywords: ['guard'],    art: '🦪', text: 'Guard. It keeps what the sea gave.' },
  { id: 'leviathan',     name: 'Old Leviathan', suit: 'tide',  kind: 'creature', cost: 7, atk: 8, hp: 8, keywords: [],           art: '🐋', text: 'Older than the tide itself.' },
  { id: 'second-wind',   name: 'Second Wind',   suit: 'tide',  kind: 'spell',    cost: 2, effect: 'insight', amount: 2, art: '🌊', text: 'Draw 2 cards.' },
  { id: 'healing-rain',  name: 'Healing Rain',  suit: 'tide',  kind: 'spell',    cost: 3, effect: 'mend', amount: 6, art: '🌧️', text: 'Restore 6 ♥ to your hero.' },

  { id: 'moss-sprite',   name: 'Moss Sprite',   suit: 'grove', kind: 'creature', cost: 1, atk: 1, hp: 2, keywords: ['tidecall'], art: '🍄', text: 'Tidecall: draw a card.' },
  { id: 'thornback',     name: 'Thornback',     suit: 'grove', kind: 'creature', cost: 3, atk: 2, hp: 5, keywords: ['guard'],    art: '🦔', text: 'Guard. Hug at your peril.' },
  { id: 'briar-stag',    name: 'Briar Stag',    suit: 'grove', kind: 'creature', cost: 4, atk: 4, hp: 5, keywords: ['surge'],    art: '🦌', text: 'Surge: +1 ⚔ when it survives a hit.' },
  { id: 'elder-treant',  name: 'Elder Treant',  suit: 'grove', kind: 'creature', cost: 6, atk: 5, hp: 9, keywords: ['guard'],    art: '🌳', text: 'Guard. It was old when the reef was young.' },
  { id: 'wild-rally',    name: 'Wild Rally',    suit: 'grove', kind: 'spell',    cost: 3, effect: 'rally', amount: 2, art: '📯', text: 'Your creatures gain +2 ⚔.' },
  { id: 'barkskin',      name: 'Barkskin Boon', suit: 'grove', kind: 'spell',    cost: 1, effect: 'mend', amount: 4, art: '🌿', text: 'Restore 4 ♥ to your hero.' },

  { id: 'gust-imp',      name: 'Gust Imp',      suit: 'gale',  kind: 'creature', cost: 1, atk: 1, hp: 1, keywords: ['swift', 'tidecall'], art: '💨', text: 'Swift. Tidecall: draw a card.' },
  { id: 'storm-falcon',  name: 'Storm Falcon',  suit: 'gale',  kind: 'creature', cost: 3, atk: 4, hp: 2, keywords: ['swift'],    art: '🦅', text: 'Swift. It arrives before the thunder.' },
  { id: 'zephyr-roc',    name: 'Zephyr Roc',    suit: 'gale',  kind: 'creature', cost: 5, atk: 4, hp: 3, keywords: ['swift', 'surge'], art: '🪶', text: 'Swift. Surge: +1 ⚔ when it survives a hit.' },
  { id: 'tempest-djinn', name: 'Tempest Djinn', suit: 'gale',  kind: 'creature', cost: 6, atk: 7, hp: 6, keywords: [],           art: '🌪️', text: 'It grants wishes. Badly.' },
  { id: 'sky-lance',     name: 'Sky Lance',     suit: 'gale',  kind: 'spell',    cost: 3, effect: 'bolt', amount: 4, art: '⚡', text: 'Deal 4 damage to any target.' },
  { id: 'tailwind',      name: 'Tailwind',      suit: 'gale',  kind: 'spell',    cost: 2, effect: 'rally', amount: 1, art: '🍃', text: 'Your creatures gain +1 ⚔.' },
];

export const cardById = (id) => CARD_POOL.find((c) => c.id === id);

// A 30-card deck: two copies of most cards, one of the giants,
// so every duel bends a different way.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) {
    const copies = card.cost >= 6 ? 1 : 2;
    for (let i = 0; i < copies; i++) deck.push(card.id);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
