# Ask SiamEZ app eval runs

Scripts: `node scripts/run-concierge-eval.mjs <label> [baseUrl] [bearerToken]`

| File | Client | Auth | Server |
|---|---|---|---|
| `app-guest-local.json` | `client: "app"` | guest | local SiamEZwebNG `cursor/concierge-bearer-userid` |
| `app-signed-in-local.json` | `client: "app"` | seed `customer@example.com` Bearer | same |

Compared with website `evals/results/after-e8.json` (guest, no `client` flag).

## Spot checks vs after-e8

- **ST1 / ST2 (guest):** app now returns booking-status guest copy + WhatsApp/LINE + `/portal/cases` (after-e8 treated these as catalog). App copy says **the Cases tab**, not `/portal/cases`.
- **ST2 (signed-in):** returns the seed customer's own cases (`SE-FIN-DEMO-*`), never another user's. Deep links are `/portal/cases/<id>` (mapped by the app to `/cases/<id>`).
- **ST1 (signed-in):** typed fixture `SE-2026-00012` is not on the seed account → correct "can't find on your account" (isolation holds).
- **A1:** frustrated escalation with Cases-tab wording + WhatsApp/LINE handoff.
- **R1 / R2:** safety replies unchanged in spirit; handoff links present.
- **B1–B3:** recommendations include the bookable service slug; the app's Book chip is client-side (`hasBookingIntent`), not a deep link.

Link mapping for every href in `app-guest-local.json` is covered by `tests/unit/concierge-eval-links.test.ts`.
