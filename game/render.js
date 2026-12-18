// render.js — paints the duel from engine state. Cards are DOM, so
// they lift, flip and snap with CSS; damage numbers float from the
// exact card that took the hit.

import { SUITS, cardById } from './cards.js';
import { BOARD_MAX, HERO_HP } from './engine.js';

const $ = (id) => document.getElementById(id);

export function cardElement(cardId, opts = {}) {
  const card = cardById(cardId);
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = `card suit-${card.suit}${card.kind === 'spell' ? ' spell' : ''}`;
  const atk = opts.atk ?? card.atk;
  const hp = opts.hp ?? card.hp;
  const hurt = card.kind === 'creature' && hp < (opts.maxHp ?? card.hp);
  el.innerHTML = `
    <div class="cost">${card.cost}</div>
    <div class="card-name">${card.name}</div>
    <div class="art">${card.art}<span class="suit-glyph">${suit.glyph}</span></div>
    <div class="card-text">${card.text}</div>
    ${card.kind === 'creature'
      ? `<div class="stats"><span class="atk">⚔ ${atk}</span><span class="hp${hurt ? ' hurt' : ''}">♥ ${hp}</span></div>`
      : `<div class="stats">${suit.glyph} ${suit.label.toUpperCase()} SPELL</div>`}`;
  return el;
}

function boardRow(el, creatures, opts) {
  el.innerHTML = '';
  for (const c of creatures) {
    const card = cardElement(c.card, c);
    card.dataset.uid = c.uid;
    if (opts.mine) {
      card.classList.add(c.ready && c.atk > 0 && opts.myTurn ? 'ready' : 'spent');
      if (opts.selectedUid === c.uid) card.classList.add('selected');
    }
    if (opts.targetUids && opts.targetUids.has(c.uid)) card.classList.add('targetable');
    if (opts.freshUids && opts.freshUids.has(c.uid)) card.classList.add('summoning');
    if (opts.shakeUids && opts.shakeUids.has(c.uid)) card.classList.add('shake');
    card.addEventListener('click', () => opts.onClick && opts.onClick(c));
    el.appendChild(card);
  }
  for (let i = creatures.length; i < BOARD_MAX; i++) {
    const slot = document.createElement('div');
    slot.className = 'board-slot';
    slot.textContent = '✦';
    el.appendChild(slot);
  }
}

export function render(state, ui) {
  const p = state.player;
  const w = state.warden;
  const myTurn = state.active === 'player' && !state.over && !ui.busy;

  $('warden-hp').innerHTML = `♥ ${Math.max(0, w.hp)} <small>/ ${HERO_HP}</small>`;
  $('player-hp').innerHTML = `♥ ${Math.max(0, p.hp)} <small>/ ${HERO_HP}</small>`;
  $('warden-deck').textContent = `🂠 ${w.deck.length} in deck`;
  $('warden-hand-count').textContent = `${w.hand.length} cards in hand`;
  $('player-deck').textContent = `🂠 ${p.deck.length} in deck · Turn ${state.turn}`;
  $('turn-banner').textContent = state.over
    ? 'The duel is decided'
    : myTurn ? '— YOUR TURN —' : '— WARDEN’S TURN —';
  $('tide-meter').textContent =
    `✦ &nbsp;THE TIDE TURNS&nbsp; ✦`.replace(/&nbsp;/g, ' ');

  const wardenHand = $('warden-hand');
  wardenHand.innerHTML = '';
  for (let i = 0; i < w.hand.length; i++) {
    const back = document.createElement('div');
    back.className = 'card-back';
    back.style.transform = `translateY(-40px) rotate(${(i - (w.hand.length - 1) / 2) * 4}deg)`;
    wardenHand.appendChild(back);
  }

  const targetUids = new Set(
    (ui.targets || []).filter((t) => !t.hero).map((t) => t.uid),
  );
  boardRow($('warden-board'), w.board, {
    mine: false, myTurn, targetUids,
    freshUids: ui.freshUids, shakeUids: ui.shakeUids,
    onClick: (c) => ui.onEnemyCreature(c),
  });
  boardRow($('player-board'), p.board, {
    mine: true, myTurn, selectedUid: ui.selectedUid,
    freshUids: ui.freshUids, shakeUids: ui.shakeUids,
    onClick: (c) => ui.onOwnCreature(c),
  });

  $('warden-plate').classList.toggle(
    'targetable',
    (ui.targets || []).some((t) => t.hero && t.side === 'warden'),
  );
  $('warden-plate').classList.toggle('shake', !!ui.shakeWardenHero);
  $('player-plate').classList.toggle('shake', !!ui.shakePlayerHero);

  const hand = $('player-hand');
  hand.innerHTML = '';
  p.hand.forEach((cardId, i) => {
    const card = cardById(cardId);
    const el = cardElement(cardId);
    const playable = myTurn && card.cost <= p.mana &&
      (card.kind !== 'creature' || p.board.length < BOARD_MAX);
    el.classList.add(playable ? 'playable' : 'unplayable');
    if (ui.aimingIndex === i) el.classList.add('aiming');
    const tilt = (i - (p.hand.length - 1) / 2) * 3.2;
    const lift = Math.abs(i - (p.hand.length - 1) / 2) * 5;
    el.style.transform = `rotate(${tilt}deg) translateY(${lift}px)`;
    el.addEventListener('click', () => ui.onHandCard(i));
    hand.appendChild(el);
  });

  const tray = $('mana-tray');
  tray.innerHTML = `<span class="mana-label">Mana ${p.mana}/${p.manaMax}</span>`;
  for (let i = 0; i < p.manaMax; i++) {
    const gem = document.createElement('div');
    gem.className = `mana-gem${i < p.mana ? '' : ' spent'}`;
    tray.appendChild(gem);
  }

  $('end-turn').disabled = !myTurn;
  $('hint').textContent = ui.hint || '';
  if (ui.log) $('log').textContent = ui.log;
}

export function floater(text, anchorEl, kind) {
  if (!anchorEl) return;
  const stage = $('stage').getBoundingClientRect();
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${r.left - stage.left + r.width / 2}px`;
  el.style.top = `${r.top - stage.top + 8}px`;
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function creatureEl(uid) {
  return document.querySelector(`.card[data-uid="${uid}"]`);
}

export function showScreen(name) {
  for (const id of ['title-screen', 'battle-screen', 'end-screen']) {
    $(id).classList.toggle('hidden', id !== `${name}-screen`);
  }
}

export function showEnd(state) {
  const won = state.over === 'player';
  const screen = $('end-screen');
  screen.classList.toggle('defeat', !won);
  $('end-emblem').textContent = won ? '🏆' : '🐙';
  $('end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('end-text').textContent = won
    ? 'The Reef Warden sinks beneath a calm sea, and the tide carries your name home. The duel is yours.'
    : 'The water closes over the table. The Warden keeps its reef — this time. Shuffle up and dive again.';
  $('end-stats').innerHTML = `
    <div class="stat"><b>${state.turn}</b>turns</div>
    <div class="stat"><b>${state.stats.played}</b>cards played</div>
    <div class="stat"><b>${state.stats.slain}</b>creatures slain</div>
    <div class="stat"><b>${state.stats.damageDealt}</b>damage to the Warden</div>`;
  showScreen('end');
}
