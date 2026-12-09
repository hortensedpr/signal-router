// Reviews a diff the way a senior GTM engineer would, and says when a human must look.
import fs from 'fs';
const diff = fs.readFileSync(process.argv[2], 'utf8').slice(0, 60000);
const prompt = `Review this diff for a lead scoring and routing tool. Check: scoring logic changes that would move leads between routes, eval thresholds lowered, hard-coded secrets, outreach copy that could invent facts. Answer in Markdown: a verdict line ("OK to merge" or "Needs a human"), then at most 5 bullet points.\n\n${diff}`;
const r = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
  body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: 800, messages: [{ role: 'user', content: prompt }] }),
});
const j = await r.json();
process.stdout.write(r.ok ? j.content.map((c) => c.text || '').join('') : `Review failed: ${r.status}`);
