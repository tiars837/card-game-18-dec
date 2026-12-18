// engine.js — duel rules and the Reef Warden's brain. Pure state
// transitions: every action returns log lines the renderer animates.

import { buildDeck, cardById } from './cards.js';

export const HERO_HP = 24;
export const BOARD_MAX = 5;
export const HAND_MAX = 8;
export const MANA_MAX = 8;

let uidCounter = 1;

export function makeRng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function freshSide(rng) {
  return {
    hp: HERO_HP,
    deck: buildDeck(rng),
    hand: [],
    board: [],
    mana: 0,
    manaMax: 0,
    fatigue: 0,
  };
}

export function newDuel(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    turn: 0,
    active: 'player',
    over: null,
    player: freshSide(rng),
    warden: freshSide(rng),
    stats: { played: 0, slain: 0, damageDealt: 0 },
  };
  for (let i = 0; i < 4; i++) drawCard(state, 'player');
  for (let i = 0; i < 4; i++) drawCard(state, 'warden');
  startTurn(state, 'player');
  return state;
}

export function drawCard(state, side) {
  const s = state[side];
  if (s.deck.length === 0) {
    s.fatigue += 1;
    s.hp -= s.fatigue;
    return { type: 'fatigue', side, amount: s.fatigue };
  }
  const id = s.deck.pop();
  if (s.hand.length < HAND_MAX) s.hand.push(id);
  return { type: 'draw', side, card: id };
}

export function startTurn(state, side) {
  const s = state[side];
  state.active = side;
  if (side === 'player') state.turn += 1;
  s.manaMax = Math.min(MANA_MAX, s.manaMax + 1);
  s.mana = s.manaMax;
  for (const c of s.board) c.ready = true;
  const events = [];
  if (state.turn > 1 || side === 'warden') events.push(drawCard(state, side));
  checkOver(state);
  return events;
}

export function canPlay(state, side, handIndex) {
  const s = state[side];
  const card = cardById(s.hand[handIndex]);
  if (!card || card.cost > s.mana) return false;
  if (card.kind === 'creature' && s.board.length >= BOARD_MAX) return false;
  return true;
}

// target: null, or { side, uid } for a creature, { side, hero: true }
export function playCard(state, side, handIndex, target) {
  const s = state[side];
  const foe = side === 'player' ? 'warden' : 'player';
  const card = cardById(s.hand[handIndex]);
  const events = [{ type: 'play', side, card: card.id }];
  s.hand.splice(handIndex, 1);
  s.mana -= card.cost;
  if (side === 'player') state.stats.played += 1;

  if (card.kind === 'creature') {
    const creature = {
      uid: uidCounter++,
      card: card.id,
      atk: card.atk,
      hp: card.hp,
      maxHp: card.hp,
      ready: card.keywords.includes('swift'),
      justPlayed: true,
    };
    s.board.push(creature);
    events.push({ type: 'summon', side, uid: creature.uid, card: card.id });
    if (card.keywords.includes('tidecall')) events.push(drawCard(state, side));
  } else if (card.effect === 'bolt') {
    events.push(...dealDamage(state, side, target, card.amount));
  } else if (card.effect === 'mend') {
    s.hp = Math.min(HERO_HP, s.hp + card.amount);
    events.push({ type: 'heal', side, amount: card.amount });
  } else if (card.effect === 'insight') {
    for (let i = 0; i < card.amount; i++) events.push(drawCard(state, side));
  } else if (card.effect === 'rally') {
    for (const c of s.board) c.atk += card.amount;
    events.push({ type: 'rally', side, amount: card.amount });
  }
  checkOver(state);
  return events;
}

export function legalTargets(state, attackerSide) {
  const foe = attackerSide === 'player' ? 'warden' : 'player';
  const guards = state[foe].board.filter(
    (c) => cardById(c.card).keywords.includes('guard'),
  );
  if (guards.length > 0) return guards.map((c) => ({ side: foe, uid: c.uid }));
  return [
    { side: foe, hero: true },
    ...state[foe].board.map((c) => ({ side: foe, uid: c.uid })),
  ];
}

function dealDamage(state, sourceSide, target, amount) {
  const events = [];
  const victim = state[target.side];
  if (target.hero) {
    victim.hp -= amount;
    events.push({ type: 'heroHit', side: target.side, amount });
    if (sourceSide === 'player') state.stats.damageDealt += amount;
  } else {
    const creature = victim.board.find((c) => c.uid === target.uid);
    if (!creature) return events;
    creature.hp -= amount;
    events.push({ type: 'creatureHit', side: target.side, uid: creature.uid, amount });
    if (creature.hp <= 0) {
      victim.board = victim.board.filter((c) => c.uid !== creature.uid);
      events.push({ type: 'death', side: target.side, uid: creature.uid, card: creature.card });
      if (target.side === 'warden') state.stats.slain += 1;
    } else if (cardById(creature.card).keywords.includes('surge')) {
      creature.atk += 1;
      events.push({ type: 'surge', side: target.side, uid: creature.uid });
    }
  }
  checkOver(state);
  return events;
}

export function attack(state, side, uid, target) {
  const s = state[side];
  const attacker = s.board.find((c) => c.uid === uid);
  if (!attacker || !attacker.ready || attacker.atk <= 0) return [];
  attacker.ready = false;
  const events = [{ type: 'attack', side, uid, target }];
  events.push(...dealDamage(state, side, target, attacker.atk));
  if (!target.hero) {
    const defender = state[target.side].board.find((c) => c.uid === target.uid);
    if (defender && defender.atk > 0) {
      events.push(...dealDamage(state, target.side, { side, uid }, defender.atk));
    }
  }
  checkOver(state);
  return events;
}

function checkOver(state) {
  if (state.over) return;
  if (state.warden.hp <= 0) state.over = 'player';
  else if (state.player.hp <= 0) state.over = 'warden';
}

// ---- The Reef Warden -------------------------------------------------
// Greedy and readable: it summons the biggest thing it can afford,
// burns your strongest creature when a bolt kills it, trades into
// Guard, and otherwise sends everything at your face. You can see
// its plan coming and counter it — that is the game.

export function wardenStep(state) {
  const w = state.warden;
  if (state.over) return null;

  // 1. Cast a bolt that kills your best creature, or finishes you.
  for (let i = 0; i < w.hand.length; i++) {
    const card = cardById(w.hand[i]);
    if (card.kind !== 'spell' || card.effect !== 'bolt' || card.cost > w.mana) continue;
    if (card.amount >= state.player.hp) {
      return { action: 'play', index: i, target: { side: 'player', hero: true } };
    }
    const prey = [...state.player.board]
      .filter((c) => c.hp <= card.amount)
      .sort((a, b) => b.atk - a.atk)[0];
    if (prey && prey.atk >= 3) {
      return { action: 'play', index: i, target: { side: 'player', uid: prey.uid } };
    }
  }

  // 2. Summon the most expensive creature it can afford.
  let best = -1;
  for (let i = 0; i < w.hand.length; i++) {
    const card = cardById(w.hand[i]);
    if (card.kind === 'creature' && card.cost <= w.mana && w.board.length < BOARD_MAX) {
      if (best < 0 || card.cost > cardById(w.hand[best]).cost) best = i;
    }
  }
  if (best >= 0) return { action: 'play', index: best, target: null };

  // 3. Value spells: draw, rally a wide board, mend when hurt.
  for (let i = 0; i < w.hand.length; i++) {
    const card = cardById(w.hand[i]);
    if (card.kind !== 'spell' || card.cost > w.mana) continue;
    if (card.effect === 'insight') return { action: 'play', index: i, target: null };
    if (card.effect === 'rally' && w.board.length >= 2) return { action: 'play', index: i, target: null };
    if (card.effect === 'mend' && w.hp <= HERO_HP - card.amount) return { action: 'play', index: i, target: null };
  }

  // 4. Attack: favourable trades first, then face.
  const ready = w.board.filter((c) => c.ready && c.atk > 0);
  if (ready.length > 0) {
    const targets = legalTargets(state, 'warden');
    for (const attacker of ready) {
      const trade = targets.find((t) => {
        if (t.hero) return false;
        const d = state.player.board.find((c) => c.uid === t.uid);
        return d && d.hp <= attacker.atk && attacker.hp > d.atk;
      });
      if (trade) return { action: 'attack', uid: attacker.uid, target: trade };
    }
    const attacker = ready[0];
    const face = targets.find((t) => t.hero);
    const target = face || targets
      .map((t) => state.player.board.find((c) => c.uid === t.uid))
      .sort((a, b) => a.hp - b.hp)
      .map((c) => ({ side: 'player', uid: c.uid }))[0];
    return { action: 'attack', uid: attacker.uid, target };
  }

  return null; // nothing left: end turn
}
