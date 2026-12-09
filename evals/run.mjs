// Eval: compare automatic routing with human labels, and review agent outputs. Fails CI below threshold.
import fs from 'fs';
import { evaluate, review } from '../lib/score.js';
const leads = JSON.parse(fs.readFileSync(new URL('../data/leads.json', import.meta.url)));
const labels = JSON.parse(fs.readFileSync(new URL('../data/labels.json', import.meta.url)));
const agent = JSON.parse(fs.readFileSync(new URL('../data/sample_agent.json', import.meta.url)));
const THRESHOLD = 0.85;
const ev = evaluate(leads, labels);
console.log(`Routing accuracy: ${ev.correct}/${ev.total} (${Math.round(ev.accuracy * 100)}%)`);
ev.rows.filter((r) => !r.ok).forEach((r) => console.log(`  disagreement ${r.id} ${r.company}: predicted ${r.predicted}, human ${r.expected}`));
let flagged = 0;
for (const l of leads) {
  if (!agent[l.id]) continue;
  const rv = review(l, agent[l.id].opener);
  if (!rv.pass) { flagged++; console.log(`  reviewer flagged ${l.id} ${l.company}: ${rv.issues.join('; ')}`); }
}
console.log(`Agent outputs flagged for a human: ${flagged}`);
if (ev.accuracy < THRESHOLD) { console.error(`Accuracy below ${THRESHOLD * 100}%`); process.exit(1); }
