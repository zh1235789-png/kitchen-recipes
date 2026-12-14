import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadApp, norm } from './harness.mjs';

const NOW = '2026-12-04T19:30:00+09:00';
const app = () => loadApp({ today: NOW, expectClean: true });
const click = (a, act, id) => a.$(`onClick({ target: { closest: s => s === '[data-act]' ? { dataset: { act: ${JSON.stringify(act)}, id: ${JSON.stringify(id)} } } : null } })`);

test('作ったを押すと1食分のPFCが cookLog に入り、取り消すと消える', () => {
  const a = app();
  const id = a.$('S.recipes[0].id');
  const pf = norm(a.$('recipePfc(S.recipes[0])'));
  a.$(`SHEET = { mode: 'recipe', id: ${JSON.stringify(id)} }`);
  click(a, 'cooked', id);
  const L = norm(a.$('S.recipes[0].cookLog'));
  assert.equal(L.length, 1);
  assert.equal(L[0].kcal, pf.kcal); assert.equal(L[0].p, pf.p);
  assert.equal(L[0].fib, pf.fib == null ? null : Math.round(pf.fib * 10) / 10); // HealthTrackerの食物繊維に使う
  assert.equal(L[0].d, '2026-12-04'); assert.match(L[0].id, /^ck/);
  assert.ok(a.$('JSON.parse(localStorage.getItem(KEY)).recipes[0].cookLog.length') === 1);
  click(a, 'uncook', id);
  assert.equal(a.$('S.recipes[0].cookLog.length'), 0);
  assert.equal(a.$('S.recipes[0].cooked.length'), 0);
});
test('PFCが無いレシピは nopfc の印つきで cookLog に入る（HealthTrackerは食事にしない。作った回数は数える）', () => {
  const a = app();
  a.$('S.recipes.unshift({ id: "rx", title: "外食", ingredients: [], steps: [], tags: [], cooked: [], pfcAuto: false, pfc: null })');
  a.$(`SHEET = { mode: 'recipe', id: 'rx' }`);
  click(a, 'cooked', 'rx');
  assert.equal(a.$('S.recipes[0].cooked.length'), 1);
  const L = norm(a.$('S.recipes[0].cookLog'));
  assert.equal(L.length, 1);
  assert.equal(L[0].nopfc, true);
  assert.equal(L[0].kcal, undefined);
});
test('PFCなしで作った分を取り消しても、前の回のPFC記録は消えない（Codex指摘）', () => {
  const a = app();
  const id = a.$('S.recipes[0].id');
  a.$(`SHEET = { mode: 'recipe', id: ${JSON.stringify(id)} }`);
  click(a, 'cooked', id);
  a.$('S.recipes[0].pfcAuto = false; S.recipes[0].pfc = null');
  click(a, 'cooked', id);
  click(a, 'uncook', id);
  assert.equal(a.$('S.recipes[0].cooked.length'), 1);
  assert.equal(a.$('S.recipes[0].cookLog.length'), 1);
  click(a, 'uncook', id);
  assert.equal(a.$('S.recipes[0].cookLog.length'), 0);
});
