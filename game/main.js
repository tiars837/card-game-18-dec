// main.js — boot, input and turn flow. Click a card to play it,
// click a ready creature then a target to attack; Space ends the
// turn. The Warden acts one visible step at a time so its plan
// can be read and countered.

import { cardById } from './cards.js';
import {
  newDuel, startTurn, playCard, attack, legalTargets, wardenStep, canPlay,
} from './engine.js';
import { render, floater, creatureEl, showScreen, showEnd } from './render.js';
import { sfx } from './audio.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let state = null;
const ui = {
  busy: false,
  selectedUid: null,
  aimingIndex: null,
  targets: [],
  freshUids: new Set(),
  shakeUids: new Set(),
  shakeWardenHero: false,
  shakePlayerHero: false,
  hint: '',
  log: '',
};

function draw() { render(state, ui); }

function describe(events) {
  const lines = [];
  for (const e of events) {
    const who = e.side === 'player' ? 'You' : 'The Warden';
    if (e.type === 'play') lines.push(`${who} play${e.side === 'player' ? '' : 's'} ${cardById(e.card).name}.`);
    if (e.type === 'death') lines.push(`${cardById(e.card).name} is slain.`);
    if (e.type === 'heal') lines.push(`${who} mend${e.side === 'player' ? '' : 's'} ${e.amount} ♥.`);
    if (e.type === 'rally') lines.push(`${who === 'You' ? 'Your' : 'The Warden’s'} creatures gain +${e.amount} ⚔.`);
    if (e.type === 'fatigue') lines.push(`${who} ${e.side === 'player' ? 'are' : 'is'} out of cards — fatigue ${e.amount}!`);
  }
  return lines.join(' ');
}

async function animate(events) {
  ui.freshUids = new Set(events.filter((e) => e.type === 'summon').map((e) => e.uid));
  ui.shakeUids = new Set(events.filter((e) => e.type === 'creatureHit').map((e) => e.uid));
  ui.shakeWardenHero = events.some((e) => e.type === 'heroHit' && e.side === 'warden');
  ui.shakePlayerHero = events.some((e) => e.type === 'heroHit' && e.side === 'player');
  draw();

  for (const e of events) {
    if (e.type === 'summon') sfx.summon();
    if (e.type === 'play') sfx.play();
    if (e.type === 'attack') sfx.attack();
    if (e.type === 'death') sfx.death();
    if (e.type === 'heal') sfx.heal();
    if (e.type === 'creatureHit') {
      sfx.hit();
      floater(`−${e.amount}`, creatureEl(e.uid), 'hurt');
    }
    if (e.type === 'heroHit') {
      sfx.hit();
      floater(`−${e.amount}`,
        document.getElementById(e.side === 'warden' ? 'warden-plate' : 'player-plate'),
        'hurt');
    }
    if (e.type === 'heal') {
      floater(`+${e.amount}`,
        document.getElementById(e.side === 'warden' ? 'warden-plate' : 'player-plate'),
        'heal');
    }
    if (e.type === 'surge') floater('+1 ⚔', creatureEl(e.uid), 'buff');
  }
  const text = describe(events);
  if (text) ui.log = text;
  draw();
  await sleep(events.some((e) => e.type === 'attack') ? 520 : 380);
  ui.freshUids.clear();
  ui.shakeUids.clear();
  ui.shakeWardenHero = ui.shakePlayerHero = false;
  draw();
}

function clearSelection() {
  ui.selectedUid = null;
  ui.aimingIndex = null;
  ui.targets = [];
  ui.hint = '';
}

async function afterAction() {
  clearSelection();
  draw();
  if (state.over) {
    await sleep(700);
    if (state.over === 'player') sfx.victory(); else sfx.defeat();
    showEnd(state);
  }
}

async function onHandCard(index) {
  if (ui.busy || state.active !== 'player' || state.over) return;
  const card = cardById(state.player.hand[index]);
  if (!canPlay(state, 'player', index)) {
    sfx.error();
    ui.hint = card.cost > state.player.mana
      ? `Not enough mana — ${card.name} costs ${card.cost}.`
      : 'Your board is full.';
    draw();
    return;
  }
  if (card.kind === 'spell' && card.effect === 'bolt') {
    ui.aimingIndex = index;
    ui.selectedUid = null;
    ui.targets = [
      { side: 'warden', hero: true },
      ...state.warden.board.map((c) => ({ side: 'warden', uid: c.uid })),
      ...state.player.board.map((c) => ({ side: 'player', uid: c.uid })),
    ];
    ui.hint = `Choose a target for ${card.name} (${card.amount} damage). Click the card again to cancel.`;
    draw();
    return;
  }
  ui.busy = true;
  await animate(playCard(state, 'player', index, null));
  ui.busy = false;
  await afterAction();
}

function onOwnCreature(creature) {
  if (ui.busy || state.active !== 'player' || state.over) return;
  if (ui.aimingIndex !== null) {
    castBoltAt({ side: 'player', uid: creature.uid });
    return;
  }
  if (!creature.ready || creature.atk <= 0) {
    sfx.error();
    ui.hint = creature.justPlayed
      ? `${cardById(creature.card).name} just arrived — it attacks next turn (Swift ones strike at once).`
      : `${cardById(creature.card).name} has already attacked this turn.`;
    draw();
    return;
  }
  ui.selectedUid = creature.uid;
  ui.targets = legalTargets(state, 'player');
  const guardUp = state.warden.board.some(
    (c) => cardById(c.card).keywords.includes('guard'),
  );
  ui.hint = guardUp
    ? 'A Guard blocks the way — it must be felled first.'
    : `${cardById(creature.card).name} ready. Choose a target: the Warden or a creature.`;
  draw();
}

async function castBoltAt(target) {
  const index = ui.aimingIndex;
  clearSelection();
  ui.busy = true;
  await animate(playCard(state, 'player', index, target));
  ui.busy = false;
  await afterAction();
}

async function onEnemyCreature(creature) {
  if (ui.busy || state.over) return;
  if (ui.aimingIndex !== null) {
    castBoltAt({ side: 'warden', uid: creature.uid });
    return;
  }
  if (ui.selectedUid === null) return;
  if (!ui.targets.some((t) => t.uid === creature.uid)) {
    sfx.error();
    ui.hint = 'A Guard must be attacked first.';
    draw();
    return;
  }
  const uid = ui.selectedUid;
  clearSelection();
  ui.busy = true;
  await animate(attack(state, 'player', uid, { side: 'warden', uid: creature.uid }));
  ui.busy = false;
  await afterAction();
}

async function onWardenHero() {
  if (ui.busy || state.over) return;
  if (ui.aimingIndex !== null) {
    castBoltAt({ side: 'warden', hero: true });
    return;
  }
  if (ui.selectedUid === null) return;
  if (!ui.targets.some((t) => t.hero)) {
    sfx.error();
    ui.hint = 'A Guard must be attacked first.';
    draw();
    return;
  }
  const uid = ui.selectedUid;
  clearSelection();
  ui.busy = true;
  await animate(attack(state, 'player', uid, { side: 'warden', hero: true }));
  ui.busy = false;
  await afterAction();
}

async function runWardenTurn() {
  ui.busy = true;
  clearSelection();
  ui.log = 'The Reef Warden stirs…';
  draw();
  await sleep(650);
  await animate(startTurn(state, 'warden'));
  let guard = 0;
  while (!state.over && guard++ < 24) {
    const step = wardenStep(state);
    if (!step) break;
    if (step.action === 'play') {
      await animate(playCard(state, 'warden', step.index, step.target));
    } else {
      await animate(attack(state, 'warden', step.uid, step.target));
    }
    await sleep(160);
  }
  if (state.over) {
    ui.busy = false;
    await afterAction();
    return;
  }
  for (const c of state.warden.board) c.justPlayed = false;
  ui.busy = false;
  sfx.turn();
  await animate(startTurn(state, 'player'));
  for (const c of state.player.board) c.justPlayed = false;
  ui.hint = 'Your turn — play cards, attack, then End Turn (Space).';
  draw();
}

async function endTurn() {
  if (ui.busy || state.active !== 'player' || state.over) return;
  await runWardenTurn();
}

function startDuel(seed) {
  state = newDuel(seed);
  clearSelection();
  ui.busy = false;
  ui.log = 'The Warden watches from the reef. Your move, Tidebound.';
  ui.hint = 'Click a glowing card to play it. You have 1 mana this turn.';
  showScreen('battle');
  draw();
}

// A staged mid-duel tableau, used for the maker's screenshots:
// real state through the same engine and renderer as live play.
function stageTableau() {
  state = newDuel(20261218);
  const put = (side, cardId, atkBonus = 0, hpLoss = 0, ready = true) => {
    const card = cardById(cardId);
    state[side].board.push({
      uid: 9000 + state[side].board.length + (side === 'warden' ? 100 : 0),
      card: cardId, atk: card.atk + atkBonus, hp: card.hp - hpLoss,
      maxHp: card.hp, ready, justPlayed: false,
    });
  };
  state.turn = 6;
  state.player.hp = 17;
  state.warden.hp = 14;
  state.player.manaMax = 6;
  state.player.mana = 4;
  state.warden.manaMax = 6;
  state.player.hand = ['storm-falcon', 'flame-lash', 'pearl-guardian', 'second-wind', 'briar-stag'];
  state.warden.hand = ['ember-hound', 'sky-lance', 'thornback', 'tidecaller'];
  put('warden', 'reef-serpent');
  put('warden', 'thornback', 0, 2);
  put('warden', 'ember-hound');
  put('player', 'briar-stag', 1);
  put('player', 'tidecaller');
  put('player', 'cinder-imp');
  ui.log = 'Briar Stag surges — the Warden’s Guard is cracking.';
  ui.hint = 'Your turn — Storm Falcon is Swift, Flame Lash can finish the Thornback.';
  showScreen('battle');
  draw();
}

function boot() {
  const params = new URLSearchParams(location.search);
  const scene = params.get('scene');
  document.getElementById('start-button').addEventListener('click', () => {
    sfx.turn();
    startDuel((Math.random() * 2 ** 31) | 0);
  });
  document.getElementById('again-button').addEventListener('click', () => {
    sfx.turn();
    startDuel((Math.random() * 2 ** 31) | 0);
  });
  document.getElementById('end-turn').addEventListener('click', endTurn);
  document.getElementById('warden-plate').addEventListener('click', onWardenHero);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); endTurn(); }
    if (e.code === 'Escape') { clearSelection(); draw(); }
    if (e.code === 'Enter' && !document.getElementById('title-screen').classList.contains('hidden')) {
      startDuel((Math.random() * 2 ** 31) | 0);
    }
  });
  ui.onHandCard = onHandCard;
  ui.onOwnCreature = onOwnCreature;
  ui.onEnemyCreature = onEnemyCreature;

  if (scene === 'battle') stageTableau();
  else if (scene === 'win' || scene === 'loss') {
    stageTableau();
    state.over = scene === 'win' ? 'player' : 'warden';
    if (scene === 'win') { state.warden.hp = 0; state.stats = { played: 14, slain: 9, damageDealt: 24 }; }
    else { state.player.hp = 0; state.stats = { played: 11, slain: 6, damageDealt: 15 }; }
    showEnd(state);
  } else {
    showScreen('title');
  }
}

boot();
