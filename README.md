# Signal Router

Demo of a GTM engineering workflow, built with AI-assisted coding: inbound visitors are scored on ICP fit and intent, routed to a sequence, an AI agent drafts the why-now and the opener, a reviewer checks every draft, and contacts are upserted to HubSpot.

- `lib/score.js`: transparent scoring, routing, eval and reviewer rules
- `api/agent.js`: live agent (Claude) with one self-correction retry when the reviewer flags a draft
- `api/hubspot.js`: batch upsert of contacts by email
- `evals/run.mjs` + `tests/`: run in CI on every push; the build fails below 85% agreement with human labels
- `.github/workflows/ai-review.yml`: AI review comment on every pull request

Live mode needs `ANTHROPIC_API_KEY` and `HUBSPOT_TOKEN` as server environment variables (and `ANTHROPIC_API_KEY` as a GitHub secret for the PR review). Without them the app runs in demo mode. All data is fictitious.

```
npm test
npm run eval
```
