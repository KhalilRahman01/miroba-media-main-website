// Google Forms' public HTML responder endpoint, not the Google Forms REST API.
// Never accept a destination, field name or authorization header from a visitor.
const endpoint = 'https://docs.google.com/forms/d/e/1FAIpQLSdWtt4Rw8jFq4tbbcq3T9aqDxy8lDEtKYP9uRXdOr2k7_ND0g/formResponse?hl=en'
const entries = {
  name: '1784891964',
  email: '1230972533',
  business: '1856298314',
  phone: '742247727',
  website: '20461104',
  service: '2065562795',
  budget: '1004810044',
  message: '2052605113',
}

export function formBody(row) {
  const fields = JSON.parse(row.details)
  const body = new URLSearchParams()
  for (const [key, entry] of Object.entries(entries)) {
    const value = fields[key] ?? ''
    const note = '\n\n[Website: ' + row.kind + ' | UTC: ' +
      new Date(row.created).toISOString() + ' | D1: ' + row.id + ']'
    body.set('entry.' + entry, key === 'message' ? value + note : value)
  }
  return body
}

async function post(row) {
  const body = formBody(row)
  try {
    const response = await fetch(endpoint, {
      method: 'POST', body, redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
      signal: AbortSignal.timeout(8000),
    })
    if (response.status !== 200) {
      await response.body?.cancel()
      return 'http_' + response.status
    }
    const html = await response.text()
    // Validation, closed-form and login pages can also return HTTP 200.
    return /Your response has been recorded\./i.test(html) &&
      !/<form\b[^>]*action=["'][^"']*\/formResponse/i.test(html)
      ? 'recorded' : 'unrecognized_page'
  } catch {
    // A timeout can occur after the form accepted the response.
    return 'unknown_delivery'
  }
}

export async function deliver(db, id) {
  const now = Date.now()
  // At most one caller (the request or cron) can claim this record.
  const claim = await db.prepare(`UPDATE google_form_delivery
    SET state='sending', attempts=attempts+1, updated=?, due=?
    WHERE inquiry_id=? AND state='pending' AND due<=? RETURNING attempts`)
    .bind(now, now + 120000, id, now).first()
  if (!claim) return
  const row = await db.prepare('SELECT id,created,kind,details FROM inquiries WHERE id=?').bind(id).first()
  if (!row) return
  const result = await post(row)
  // Retry explicit rate limits only. Google Forms has no idempotency key.
  const retry = result === 'http_429' && claim.attempts < 5
  const state = result === 'recorded' ? 'confirmed' : retry ? 'pending' : 'review'
  const end = Date.now()
  const due = retry ? end + 300000 * 2 ** (claim.attempts - 1) : end
  await db.prepare(`UPDATE google_form_delivery SET state=?,result=?,updated=?,due=?
    WHERE inquiry_id=? AND state='sending' AND attempts=?`)
    .bind(state, result, end, due, id, claim.attempts).run()
  if (state !== 'confirmed') console.warn('Google Form delivery', id, state, result)
}

export async function processPending(db) {
  const now = Date.now()
  await db.prepare(`UPDATE google_form_delivery
    SET state='review', result='interrupted', updated=?
    WHERE state='sending' AND due<=?`).bind(now, now).run()
  const { results } = await db.prepare(`SELECT inquiry_id FROM google_form_delivery
    WHERE state='pending' AND due<=? ORDER BY due LIMIT 8`).bind(now).all()
  for (const row of results) await deliver(db, row.inquiry_id)
}
