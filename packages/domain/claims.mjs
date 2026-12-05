const restricted = new Set(['testimonial','client_reference']);
export function publishable(claim, now = new Date()) {
  return claim.status === 'confirmed' && Boolean(claim.text?.trim() && claim.owner?.trim() && claim.evidence?.trim() && claim.approved_by?.trim())
    && Date.parse(claim.approved_at) <= +now && Date.parse(claim.expires_at) > +now
    && (!restricted.has(claim.kind) || Boolean(claim.consent_proof?.trim()));
}
export function resolveClaim(records, id, production, now = new Date()) {
  const claim = records.find(record => record.id === id);
  if (!claim || (production && !publishable(claim, now))) return null;
  return claim;
}
