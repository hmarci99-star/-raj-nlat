import { test } from 'node:test';
import assert from 'node:assert/strict';
import { szinkronTeendo, esemenyKulcs } from '../src/gszinkron.js';

const e = { start: { date: '2026-12-08' }, end: { date: '2026-12-10' }, summary: 'Kivitelezés – Kiss Béla', location: 'Miskolc' };

test('elfogadott, időponttal, még nincs fent: létrehozás', () => {
  assert.deepEqual(szinkronTeendo({ elfogadva: true, esemeny: e }), { tipus: 'letrehoz', kulcs: esemenyKulcs(e) });
});
test('fent van, nem változott: nincs teendő; változott az időpont: frissítés', () => {
  assert.equal(szinkronTeendo({ elfogadva: true, esemeny: e, esemenyId: 'x', utolsoKulcs: esemenyKulcs(e) }), null);
  const uj = { ...e, start: { date: '2026-12-09' } };
  assert.equal(szinkronTeendo({ elfogadva: true, esemeny: uj, esemenyId: 'x', utolsoKulcs: esemenyKulcs(e) }).tipus, 'frissit');
});
test('kézzel felvitt esemény elfogadáskor átvéve (frissítés), nem kerül fel kétszer', () => {
  assert.equal(szinkronTeendo({ elfogadva: true, esemeny: e, esemenyId: 'kezi' }).tipus, 'frissit');
});
test('nem elfogadott vagy nincs időpont: nincs létrehozás; az automatikusan felvitt törlődik, a kézihez nem nyúl', () => {
  assert.equal(szinkronTeendo({ elfogadva: false, esemeny: e }), null);
  assert.equal(szinkronTeendo({ elfogadva: true, esemeny: null }), null);
  assert.deepEqual(szinkronTeendo({ elfogadva: false, esemeny: e, esemenyId: 'x', utolsoKulcs: 'k' }), { tipus: 'torol' });
  assert.equal(szinkronTeendo({ elfogadva: false, esemeny: e, esemenyId: 'kezi' }), null);
});
