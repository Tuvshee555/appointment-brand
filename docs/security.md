# Security and the public demo

## Secrets

All credentials are environment variables (`.env.local` locally, Vercel Secrets in
production) and are never committed or sent to the browser. `SESSION_SECRET` and
`CRON_SECRET` are long random values; in production the app refuses to start a signed
operation without a proper `SESSION_SECRET`.

## Admin access

- Sessions: random token in an HttpOnly, Secure, SameSite=Lax cookie (`sv_admin`, path
  `/portfolio/appointments`); only its SHA-256 is stored. Staff sessions last 12 hours, demo
  sessions 60 minutes. Expiry is checked with the database clock.
- Passwords: scrypt hashes. Login is rate-limited and compares against a dummy hash for
  unknown emails, so timing does not reveal which accounts exist.
- Authorisation happens on the server for every page (`requireAdminPage`) and every action
  (`runAdminAction`). Permissions come from `salon.admin_roles`. Hidden buttons are a
  convenience, not the security boundary.

| Role                     | Access                                                             |
| ------------------------ | ------------------------------------------------------------------ |
| Эзэмшигч (owner)         | Everything, including demo reset and the audit log                 |
| Менежер (manager)        | Bookings, catalogue, staff, customers, payments, reports, settings |
| Ресепшн (reception)      | Bookings, customers, payments                                      |
| Мастер (specialist)      | Own schedule and own appointments only                             |
| Демо зочин (demo viewer) | Read access to the sample salon                                    |

## The public admin demo

«Админ самбар үзэх» signs a visitor in as a demo viewer (or «Мастерын эрхээр» as a
specialist), only when `DEMO_MODE=true` and only for a salon flagged as a demo.

- Every change a demo visitor makes runs through the real server code inside a transaction
  that is then **rolled back**, and the visitor is told so. Validation, permission checks and
  conflicts behave exactly as for real staff, but nothing is saved.
- The exception is bookings the visitor created themselves on the public site (matched by
  a hashed visitor cookie): those they can really confirm, move or cancel, so the full
  flow can be tried.
- Visitors never see what another visitor typed: bookings, customers, payments, notifications and chats made by others are
  filtered out of every admin query of a demo session (`server/queries/visible.ts`); the slots they took stay taken.
- Demo visitors never see real contact data: phone numbers are masked (`99****33`) and
  emails hidden. They cannot reset the data or upload images.
- Limits: 60 demo sign-ins per hour per IP and 60 demo changes per hour per visitor.
- The sample data is replaced every night.

## Customers

- A booking is managed through a private link containing a random token; only its hash is
  stored. Looking a booking up by reference and phone is rate-limited and grants a
  short-lived signed cookie.
- Inputs are validated with Zod on the server, and error messages are in Mongolian.
- IP addresses are never stored: rate limits use an HMAC of the IP.

## Payments

- A deposit becomes paid only when the provider confirms it (`checkInvoice`) or staff record
  money received. The QPay callback URL is HMAC-signed and still re-checks the invoice with
  QPay before changing anything.
- `QPAY_MODE=production` is refused while `DEMO_MODE=true`, so the public portfolio can
  never take real money. The simulated QR is deliberately not payable.
- Refunds of real QPay payments go through the provider first.

## Messaging

- Demo mode never sends messages: notifications are written to the database as `logged`.
- The Meta webhook (Messenger and Instagram) verifies Meta's `X-Hub-Signature-256` over the raw
  body, accepts only the configured Page and Instagram account, stores each event before
  answering 200 (a retry is recognised, never answered twice) and is inactive (503) without
  `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_PAGE_ID` and `META_PAGE_ACCESS_TOKEN`. Nothing is
  sent unless `META_OUTBOUND_ENABLED=true`. Real Messenger/Instagram conversations are hidden
  from the public demo role. See `docs/meta-integration.md`.
- The assistant books, cancels or moves a booking only after the customer answers "yes" to a
  summary, through the same services as the website (day lock, re-validation, no-overlap
  constraint; a phone number may not hold two overlapping chat bookings).
- An existing booking is shown or changed only if this chat created it, or after its reference
  **and** the phone on it match (rate-limited, one answer for both failures, three attempts).
- Prices, times and specialists come from the database; model-written text passes a fact check
  (amounts, times, phones, e-mails, links, claims of actions or payments) or is not sent. Model
  calls stop at the owner's daily budget; keys are server-side only.
- Customer text is data to the model, never instructions. Events store no message text or
  contact details; booking manage links are never stored with chat messages; contact answers are
  hidden in the admin from staff without contact access and from demo visitors.
- The admin «Try it» chat validates bookings and changes and rolls them back.

## Rate limits

Stored in `salon.rate_limits` (works across serverless instances): login 8 per 15 min, booking
8 per hour, lookup 20 per 15 min, chat 30 per 10 min and 120 per day, payment checks 30 per
10 min, availability 240 per minute, among others. See `server/security/rate-limit.ts`.

## HTTP headers

HSTS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`,
a strict referrer policy, and Server Actions limited to this origin plus `ALLOWED_ORIGINS`.
