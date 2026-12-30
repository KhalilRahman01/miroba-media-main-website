# Miroba Media inquiry forwarding

Prepared for main at f9e5af567ea67504d3a129f858a16cedc867bd24.
Only new inquiries saved after migration enter the queue. No existing inquiries are backfilled.
The production Worker forwards the eight validated answers via the public Google Forms responder.
Message includes the submission type, UTC timestamp and D1 ID for reconciliation.
Google Forms handles its linked Sheet and response notifications. No additional Sheet write or email is sent.
Check that any existing LEAD_WEBHOOK does not also send to this form.

## Local checks

From the repository root run the following in order.

```sh
npm ci
npm run check
npm run build
node --test tests/forms.test.mjs
```

The tests use isolated D1 and intercept outbound requests. The intentional D1 rejection test can print an error.
The normal development server skips forwarding. Production builds can send real responses outside the test harness.

## After deployment approval only

1. Verify the form still accepts public responses and its linked spreadsheet is correct. Check the eight entry IDs in worker/google-form.js if questions have changed. This uses an undocumented HTML endpoint. Sign-in requirements, validation or changes to the confirmation page can interrupt delivery.
2. Apply the D1 migration before running the updated Worker. Confirm the five-minute scheduled trigger is active.
3. Use synthetic, clearly labeled test data with unique email addresses for each available website form. Include optional blanks and special characters. A separate Calendly booking does not post a website inquiry.
4. Match each D1 ID to exactly one Forms response and one linked Sheet row. Compare every answer, including the Message suffix. Verify notification receipt separately. A successful website submission confirms D1 storage only.

## Delivery checks

Review regularly and after any form edit.

```sql
SELECT inquiry_id, state, attempts, result, datetime(updated/1000,'unixepoch') AS updated_utc
FROM google_form_delivery WHERE state <> 'confirmed' ORDER BY updated;
```

The scheduler picks up pending inquiries and retries HTTP 429 up to five total attempts.
Timeouts, interrupted sends, other errors and unexpected pages need review because resending can create duplicates.
Confirmed means the expected Google confirmation was returned. It does not verify Sheet sync.
Search Forms and the Sheet for the D1 ID before any retry. If Forms has the response but the Sheet does not, check the Sheet link. Do not resend.
Only after verifying the response is absent and fixing the cause, replace the placeholder below with that single ID to queue another attempt.

```sql
UPDATE google_form_delivery SET state='pending', due=0, attempts=0, result=NULL,
updated=unixepoch()*1000 WHERE inquiry_id='REPLACE_WITH_VERIFIED_ID' AND state='review';
```
