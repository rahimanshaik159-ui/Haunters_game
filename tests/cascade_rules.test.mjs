// Offline simulation of firebase/database.rules.json using targaryen rules simulator.
// To run: npm i --no-save targaryen@3 && node --test tests/cascade_rules_test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const require = createRequire(import.meta.url);
let targaryen = null;
try { targaryen = require(process.env.TARGARYEN_PATH || 'targaryen'); } catch { }
const rules = JSON.parse(readFileSync(new URL('../firebase/database.rules.json', import.meta.url)));
const NOW = 1_700_000_000_000;
const base = () => ({
  games: { G: { meta: { host: 'host', status: 'waiting' },
    players: { host: { name: 'host', role: 'civilian', alive: true, health: 100 } } } },
});
const db = (extra, uid) => targaryen.database(rules, base(extra), NOW).as(uid ? { uid } : null).with({ now: NOW });

test('cascade: unauthenticated denied whole game', () => {
  const r = targaryen.database(rules, base(), NOW).read('/games/G', { now: NOW });
  assert.equal(r.allowed, false, 'unauthenticated must be denied whole-game read: ' + (r.info||''));
});

test('cascade: unauthenticated denied meta', () => {
  const r = targaryen.database(rules, base(), NOW).read('/games/G/meta', { now: NOW });
  assert.equal(r.allowed, false, 'unauthenticated must be denied meta read');
});

test('cascade: unauthenticated denied players', () => {
  const r = targaryen.database(rules, base(), NOW).read('/games/G/players/host', { now: NOW });
  assert.equal(r.allowed, false, 'unauthenticated must be denied players read');
});

test('cascade: authenticated stranger denied whole game', () => {
  const r = targaryen.database(rules, base(), NOW).as({ uid: 'stranger' }).read('/games/G', { now: NOW });
  assert.equal(r.allowed, false, 'stranger must be denied whole-game read: ' + (r.info||''));
});

test('cascade: authenticated stranger allowed meta (room discovery)', () => {
  const r = targaryen.database(rules, base(), NOW).as({ uid: 'stranger' }).read('/games/G/meta', { now: NOW });
  assert.equal(r.allowed, true, 'meta readable by any authenticated user for room discovery');
});

test('cascade: authenticated stranger denied players', () => {
  const r = targaryen.database(rules, base(), NOW).as({ uid: 'stranger' }).read('/games/G/players/host', { now: NOW });
  assert.equal(r.allowed, false, 'stranger must be denied players read');
});

test('cascade: authorized member reads whole game', () => {
  const r = targaryen.database(rules, base(), NOW).as({ uid: 'host' }).read('/games/G', { now: NOW });
  assert.equal(r.allowed, true, 'member must read whole game');
});

test('cascade: lobby read requires auth', () => {
  const r = targaryen.database(rules, base(), NOW).read('/lobby', { now: NOW });
  assert.equal(r.allowed, false, 'lobby read must require auth');
});

test('cascade: lobby read requires auth (stranger)', () => {
  const r = targaryen.database(rules, base(), NOW).as({ uid: 'stranger' }).read('/lobby', { now: NOW });
  assert.equal(r.allowed, true, 'lobby read requires only auth for discovery');
});

test('cascade: unauthenticated lobby read denied', () => {
  const r = targaryen.database(rules, base(), NOW).read('/lobby', { now: NOW });
  assert.equal(r.allowed, false, 'unauthenticated lobby read denied');
});

test('cascade: users read/write restricted to owner', () => {
  const own = targaryen.database(rules, base(), NOW).as({ uid: 'host' }).read('/users/host', { now: NOW });
  const other = targaryen.database(rules, base(), NOW).as({ uid: 'stranger' }).read('/users/host', { now: NOW });
  assert.equal(own.allowed, true);
  assert.equal(other.allowed, false);
});

test('cascade: completed match privacy (host writes meta ended)', () => {
  const d = db({}, 'host');
  const r = d.write('/games/G/meta/status', 'ended', { now: NOW });
  assert.equal(r.allowed, true, 'host may end match');
});

test('cascade: public lobby discovery write rules', () => {
  const r = targaryen.database(rules, base(), NOW).as({ uid: 'host' }).write('/lobby/G', { name: 'test', host: 'host', radius: 500, max: 8, createdAt: NOW, open: true }, { now: NOW });
  assert.equal(r.allowed, true, 'host may create public lobby entry');
});
