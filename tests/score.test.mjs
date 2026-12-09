import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { route, evaluate, review } from '../lib/score.js';
const leads = JSON.parse(fs.readFileSync(new URL('../data/leads.json', import.meta.url)));
const labels = JSON.parse(fs.readFileSync(new URL('../data/labels.json', import.meta.url)));
const agent = JSON.parse(fs.readFileSync(new URL('../data/sample_agent.json', import.meta.url)));
const byId = Object.fromEntries(leads.map((l) => [l.id, l]));

test('demo request from an ICP buyer goes to an AE', () => assert.equal(route(byId.L01).route, 'hot'));
test('careers-only visitors are excluded', () => assert.equal(route(byId.L06).route, 'exclude'));
test('scores stay between 0 and 100', () => leads.forEach((l) => { const s = route(l).score; assert.ok(s >= 0 && s <= 100); }));
test('routing agrees with human labels at least 85% of the time', () => assert.ok(evaluate(leads, labels).accuracy >= 0.85));
test('reviewer flags an invented number', () => {
  const rv = review(byId.L09, agent.L09.opener);
  assert.equal(rv.pass, false);
  assert.ok(rv.issues.some((i) => i.includes('40')));
});
test('reviewer passes grounded openers', () => ['L01', 'L04', 'L10'].forEach((id) => assert.equal(review(byId[id], agent[id].opener).pass, true, id)));
