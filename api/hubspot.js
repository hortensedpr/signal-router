// Upserts the routed leads as HubSpot contacts (batch upsert by email).
// Needs HUBSPOT_TOKEN (private app, crm.objects.contacts.write) in the Vercel project settings.
// Without it, returns the exact payload that would be sent.
import { route } from '../lib/score.js';

const STATUS = { hot: 'NEW', sdr: 'OPEN', nurture: 'BAD_TIMING', newsletter: 'BAD_TIMING', exclude: 'UNQUALIFIED' };

export function payload(leads) {
  return {
    inputs: leads.map((l) => {
      const r = route(l);
      const [firstname, ...rest] = l.contact.split(' ');
      return {
        idProperty: 'email',
        id: `${firstname}.${rest.join('')}@${l.domain}`.toLowerCase(),
        properties: { firstname, lastname: rest.join(' '), company: l.company, jobtitle: l.role, hs_lead_status: STATUS[r.route] },
      };
    }),
  };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const body = payload(req.body.leads || []);
  if (!process.env.HUBSPOT_TOKEN) return res.status(501).json({ error: 'No HubSpot token configured: preview only.', preview: body });
  const r = await fetch('https://api.hubapi.com/crm/v3/objects/contacts/batch/upsert', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.HUBSPOT_TOKEN}` },
    body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  return res.status(r.status).json({ sent: body.inputs.length, hubspot: j });
}
