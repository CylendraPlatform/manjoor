# WhatsApp number update — prepared, activation pending

Owner-confirmed official MANJOOR number:

- Local: `07749455485`
- International: `+9647749455485`
- Link: `https://wa.me/9647749455485`

**WhatsApp is NOT yet activated on this number.** These changes are prepared on
branch `chore/whatsapp-number-prep` and must not be deployed to production until
the owner confirms activation. Production keeps the previous working number
(`9647871857930`) until then.

## Single source of truth

The business number is already config-driven — no digits are hardcoded in any
component. Everything resolves through:

- `src/lib/whatsapp.ts` → `configuredWhatsAppNumber()` reads
  `import.meta.env.VITE_BUSINESS_WHATSAPP`, falling back to
  `brand.contact.whatsapp` (kept empty on purpose).
- `buildWhatsAppUrl()` / `WhatsAppCta` use that one value for **every** CTA:
  product inquiries, custom orders, wholesale, contact-page card, and
  post-submission reference follow-up.

So the production switch is a **single environment variable**, not a code change.

## Environment settings requiring update (at activation only)

| Where | Variable | From | To |
|-------|----------|------|----|
| Netlify build env (production, manjoor.netlify.app) | `VITE_BUSINESS_WHATSAPP` | `9647871857930` | `9647749455485` |

Changing a `VITE_*` value only takes effect on the next `npm run build` +
`dist` upload. Do not change it before activation.

## Files changed on this branch (prepared, not deployed)

| File | Change |
|------|--------|
| `src/config/brand.ts` | `contact.phone` set to `07749455485` (display only); `contact.whatsapp` stays empty so the single source remains the env var. |
| `.env.example` | `VITE_BUSINESS_WHATSAPP` template updated to `9647749455485` with an activation-pending note. |
| `docs/launch/PRODUCTION_ENVIRONMENT.md` | Documents current vs. official number and the gated switch procedure. |
| `src/lib/whatsapp.test.ts` | Normalization fixtures updated to the new number (proves it is a valid `^9647\d{9}$` destination). |
| `src/pages/marketing/ContactPage.test.tsx` | Test business number updated to the new number. |

No Supabase, quotation, or payment code is touched.

## Not changed on purpose

- Production Netlify `VITE_BUSINESS_WHATSAPP` (stays `9647871857930` until activation).
- `brand.contact.whatsapp` (left empty — the env var is the source; an empty
  fallback can never point CTAs at an unverified number).
- Historical phase reports (dated records) that mention the old number.
- Contact card copy «افتح محادثة واتساب» — a call to action, not a claim that
  WhatsApp is active; by the time it ships, activation will be confirmed.

## Verification checklist

Done now (branch, pre-deploy):

- [x] New number normalizes: `normalizeBusinessWhatsApp("07749455485") === "9647749455485"` (unit test).
- [x] Single-source confirmed: no number literal in components (grep).
- [x] Gates green on the branch: tsc, ESLint, Vitest, P0, production build.
- [x] No Supabase / quotation changes.

Run at activation (owner confirms WhatsApp is live):

- [ ] Owner confirms `https://wa.me/9647749455485` opens a real conversation.
- [ ] Set Netlify `VITE_BUSINESS_WHATSAPP=9647749455485`.
- [ ] Merge `chore/whatsapp-number-prep`, build main with the production env, deploy `dist` to manjoor.netlify.app (previous deploy preserved for rollback; GitHub not connected to Netlify).
- [ ] Live-verify every CTA opens the new number: product, custom order, wholesale, contact card, post-submission follow-up.
- [ ] Contact page shows the official phone `07749455485`.
- [ ] Desktop and mobile unchanged otherwise.
