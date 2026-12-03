# Xelon Market

**Trade the world's markets.**

A production-quality frontend prototype for a forex/CFD trading platform. Built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase auth. Market data is simulated by default; optional live forex feeds can be enabled with environment variables. There is no broker connection and no real money anywhere in this project.

> **Prototype — simulated data. No real trading.** Every account, balance, position, and price in the UI is illustrative unless you explicitly enable live data.

---

## Quick start

Requires Node.js 20+.

```bash
npm install
cp .env.local.example .env.local   # then fill in your Supabase values
npm run dev
```

Open <http://localhost:3000>.

Without Supabase credentials the marketing site and auth screens still render, but `/dashboard` shows a setup notice instead of the trading shell and auth submissions explain that Supabase is not configured. You can preview the full dashboard UI only after configuring Supabase and signing up.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run typecheck` | `tsc --noEmit` |

---

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. In **Project Settings → API**, copy the **Project URL** and **anon public key** into `.env.local`:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
   ```

   Newer projects issue a publishable key (`sb_publishable_...`); you can put it in `NEXT_PUBLIC_SUPABASE_ANON_KEY` or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — both are accepted. Only the anon/publishable key belongs here. Never add the service-role key to any `NEXT_PUBLIC_*` variable or client code.

3. Run [`supabase/schema.sql`](supabase/schema.sql) in the **SQL Editor**. It creates:
   - `public.profiles` (`id`, `full_name`, `country`, `created_at`)
   - a trigger that auto-creates a profile row on signup
   - RLS policies so authenticated users can only select/update their own profile

4. In **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:3000` (or your deployed origin)
   - **Redirect URLs**: add `http://localhost:3000/auth/callback` and the deployed equivalent

5. In **Authentication → Providers → Email**, keep email confirmations enabled. Confirmed accounts are required before login succeeds; the UI handles the "check your email" state and the unconfirmed-email error.

6. In **Authentication → Settings**, set the minimum password length to **8** so the server enforces the same rule as the client.

Deploying? Add the deployed callback URL (`https://your-domain/auth/callback`) to the redirect allow-list as well.

---

## What's real vs. mocked

| Area | Status |
| --- | --- |
| Email/password signup, confirmation, login, logout, forgot/reset password | **Real** — Supabase Auth through `@supabase/ssr`, cookie sessions, `proxy.ts` token refresh |
| `/dashboard/*` protection | **Real** — unauthenticated visitors are redirected to `/login?next=…` |
| Profiles table + RLS | **Real** — schema provided in `supabase/schema.sql`; editable from `/dashboard/settings` |
| Session persistence ("Remember me" = 30-day cookie) | **Real** |
| Prices, spreads, 24h changes | **Simulated by default** — random walk in [`lib/services/demo/market-data.ts`](lib/services/demo/market-data.ts), seeded from [`lib/mock/markets.ts`](lib/mock/markets.ts). `NEXT_PUBLIC_DATA_MODE=live` switches to the Deriv tick stream. |
| Candlestick history | **Synthetic by default** — deterministic OHLC generator in [`lib/mock/ohlc.ts`](lib/mock/ohlc.ts). Optional OANDA practice candles through `app/api/candles/route.ts`. |
| Account balance, margin, equity, P&L | **Simulated, stateful** — starts at $100,000 and updates as you open/close trades, deposit, or withdraw. Persisted in `localStorage` under `xelon.*`. |
| Watchlist, notifications | **Stateful demo** — favorites and notification read state persist per browser |
| Quick Trade | **Simulated execution** — validates lots, shows a confirmation modal with pip value and estimated margin, then stores a position with live P&L. Nothing is sent to a broker. |
| Close position | **Simulated** — confirmation modal, realized P&L credited/debited to the demo balance, archived in History |
| Deposit / Withdraw | **Demo: simulated** — method selector, 2-second processing state, balance and transaction log persisted in `localStorage`. **Live: M-Pesa STK Push** through Daraja plus **manual till deposits** verified by an admin (requires the `MPESA_*` variables + service-role key); withdrawals still disabled |
| Google / Apple sign-in | **UI only** — buttons show a "coming soon" toast; OAuth flows are out of scope |
| Markets, Wallet, History, Settings pages | **Implemented** — live quotes, funding, closed-trade log, profile/theme/notification preferences |
| Contact form | **Real validation** — server action; delivers through Resend when `RESEND_API_KEY` is set, otherwise acknowledges locally |
| Admin, KYC, payments, live broker order API | Admin: **manual deposit approvals** at `/admin/deposits`. KYC, live broker order API: out of scope |

### Mock data files

All simulated data lives in one place, marked `// MOCK — replace with real feed`:

- `lib/mock/markets.ts` — 12 instruments (10 forex pairs + gold/silver) with pip size, contract size, and starting quotes
- `lib/mock/account.ts` — decorative landing-card account values
- `lib/mock/ohlc.ts` — deterministic candle generator
- `lib/services/demo/market-data.ts` — client-side quote simulation used by the demo adapter

### Switching between demo and live

All market, execution, and account access goes through typed adapters in `lib/services`. Components only touch the hooks (`useMarketData`, `useExecution`, `useAccount`); they never import a service instance directly, so the mode can change without editing UI code.

| Mode | Quotes | Account state | Execution | Payments |
| --- | --- | --- | --- | --- |
| `demo` (default) | Random walk in `lib/services/demo/market-data.ts` | `localStorage` under `xelon.*` | Simulated fills after 400 ms; deposits/withdrawals process for 2 s | Simulated |
| `live` | Deriv tick stream (`wss://api.derivws.com/trading/v1/options/ws/public`); falls back to the demo stream after 3 consecutive failures | Supabase `profiles.balance`, `positions`, and `trade_history` for `auth.uid()` | Disabled — Buy/Sell confirm shows “Live execution is not yet available.” | M-Pesa STK Push deposits (Daraja) when `MPESA_*` is configured; withdrawals still disabled |

Set `NEXT_PUBLIC_DATA_MODE=live` in `.env.local` and restart the dev server. Run the `positions` and `trade_history` statements in `supabase/schema.sql` first. Set it back to `demo` (or remove the variable) to return to the self-contained simulator.

The dashboard header also has a runtime **Demo / Live** switch (and a matching item in the account menu). It changes adapters without a rebuild, stores the choice in `localStorage` under `xelon.data-mode`, and overrides the env default for that browser until you switch back.

### Swapping mocks for live forex APIs

Quotes and account state follow `NEXT_PUBLIC_DATA_MODE` (see above). News and calendar feeds still use `NEXT_PUBLIC_USE_LIVE_DATA=true`; each feed falls back to its simulated counterpart on error, so the UI never goes blank.

| Feed | Source | Env | Notes |
| --- | --- | --- | --- |
| Ticks | Deriv WebSocket (`wss://ws.derivws.com/websockets/v3?app_id=1089`) | `NEXT_PUBLIC_DATA_MODE=live` | Subscribes to `frxEURUSD`…`frxXAGUSD`; ask is derived from the quote plus each instrument's spread. Exponential backoff (1s, 2s, 4s, capped at 30s), then falls back to the demo stream after 3 consecutive failures with one console warning. |
| Candles | Synthetic in both modes | — | Live mode uses the same deterministic generator for now; the OANDA proxy (`app/api/candles/route.ts`, `OANDA_API_TOKEN`, server-only) is the intended future source. |
| News | ForexFactory via rss2json | `NEXT_PUBLIC_USE_LIVE_DATA=true` | Falls back to three static headlines. |
| Calendar | faireconomy weekly JSON | `NEXT_PUBLIC_USE_LIVE_DATA=true` | Falls back to a static this-week schedule. |

Responses are cached in `sessionStorage` for 60 seconds and fetched client-side with `AbortController`. Keep the flags off for deterministic demos.

> **Why OANDA is proxied:** a `NEXT_PUBLIC_*` OANDA token would be bundled into client JavaScript. The server route keeps it private, at the cost of one extra hop.

### Phase 2

The adapter layer is in place behind `lib/services`. Live deposits now route through M-Pesa (see below). The next step is live order routing and server-side portfolio writes: implement `placeOrder` / `closePosition` in `lib/services/live/execution.ts` and wire M-Pesa B2C withdrawals, keeping the component hooks (`useMarketData`, `useExecution`, `useAccount`) unchanged.

---

## M-Pesa deposits (Daraja)

Live mode supports real M-Pesa STK Push deposits through Safaricom's Daraja API (`@kepas/daraja-js`). Demo mode is untouched: deposits stay local, take 2 seconds, and never call Safaricom.

### Flow

1. The deposit modal (live mode, Deposit tab) collects a Kenyan phone number and an amount in KES, with a minimum of **$5** (KES 645 at the default 129 rate, rounded up so it never credits less than $5). Instant STK Push is currently marked “Coming soon” in the UI; Manual Till Deposit is the active flow.
2. [`initiateDeposit`](app/actions/mpesa.ts) validates the phone/amount, inserts a pending row into `deposit_intents`, and asks Daraja to send an STK Push.
3. Safaricom posts the result to `/api/mpesa/callback?token=…` ([`app/api/mpesa/callback/route.ts`](app/api/mpesa/callback/route.ts)).
4. The callback verifies the token, validates the body shape, checks idempotency, verifies the amount, then calls `finalize_deposit` — a security-definer function that marks the intent completed and credits `profiles.balance` in one transaction.
5. While waiting, the modal polls `checkDepositStatus` every 2 seconds for up to 60 seconds, showing “Waiting for M-Pesa confirmation…”.

### Where to put your M-Pesa keys

| Variable | Where to get it |
| --- | --- |
| `MPESA_CONSUMER_KEY` | Daraja Portal → My Apps → your app → Keys tab |
| `MPESA_CONSUMER_SECRET` | Daraja Portal → My Apps → your app → Keys tab |
| `MPESA_SHORTCODE` | Your Till / Paybill number (sandbox: `174379`) |
| `MPESA_PASSKEY` | Daraja Portal → your app → Lipa na M-Pesa Online → Passkey |
| `MPESA_ENVIRONMENT` | `sandbox` or `production` |
| `MPESA_CALLBACK_SECRET` | Generate yourself: `openssl rand -hex 32` |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` locally, your HTTPS URL when deployed |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` (server-only) |
| `NEXT_PUBLIC_USD_KES_RATE` | Fixed USD→KES rate for crediting deposits and dual display (default `129`) |
| `NEXT_PUBLIC_MPESA_TILL_NUMBER` | Your buy-goods Till number, shown in the Manual Till Deposit form |

Customers pay in KES; the wallet balance is USD. Each deposit stores the KES amount for matching and credits `KES / NEXT_PUBLIC_USD_KES_RATE` (rounded to cents) to `profiles.balance`. The wallet and dashboard show the KES equivalent beneath dollar amounts, and each live deposit lists both the KES paid and the USD credited. The rate is fixed at build time — no live FX feed — so accounting stays deterministic.

### Manual till deposits (admin approval)

The live deposit modal has two modes: **Instant STK Push** (Daraja, disabled and labelled “Coming soon”) and **Manual Till Deposit**, the active flow:

1. The customer sends money to the till (`NEXT_PUBLIC_MPESA_TILL_NUMBER`, account name “Malihub Enterprises”), then submits the amount and the M-Pesa receipt code in the deposit modal.
2. [`submitManualDeposit`](app/actions/manual-deposit.ts) normalizes the code (uppercase, spaces removed), requires 8–12 letters/digits, and inserts a `pending` row in `manual_deposits`. The receipt column is unique, so a code can only be used once — duplicates get “This receipt code has already been used.”
3. An admin opens `/admin/deposits`, matches the code against the till statement, and approves or rejects it with a preset reason (for example “Amount received differs from the amount entered”).
4. Approving calls `approve_manual_deposit`, which locks the deposit and profile rows, credits the USD equivalent of the KES amount, writes a `balance_logs` row, and marks the deposit approved — all in one transaction.
5. Rejected deposits appear in the wallet with the reason and a **Resend for approval** button (`resend_manual_deposit` puts the same row back in the queue). Pending and rejected requests also appear in the notifications panel, and the footer watcher shows a one-off toast when a request is approved or rejected.

Run [`supabase/manual-deposits.sql`](supabase/manual-deposits.sql) once in the Supabase SQL editor (after `schema.sql`). It adds `profiles.is_admin`, `profiles.email`, the `manual_deposits` and `balance_logs` tables, RLS policies, and the two RPCs.

Grant yourself admin access after signing up:

```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

`/admin/deposits` and `/admin/*` redirect signed-out visitors to `/login` and non-admins to `/dashboard`.

The admin console also has an overview (`/admin`) with pending deposits, pending withdrawals, 30-day approvals, user counts, and total balances, plus a users page (`/admin/users`) for audited balance credits/debits, granting or revoking admin access, and creating or removing accounts. Run [`supabase/admin-tools.sql`](supabase/admin-tools.sql) for the `admin_adjust_balance` and `admin_set_user_admin` functions. Creating and deleting users uses the Supabase Admin API, so `SUPABASE_SERVICE_ROLE_KEY` must be set on the server. Admins see an **Admin console** link in the dashboard sidebar.

### Withdrawals and resubmissions

Run [`supabase/fund-flows.sql`](supabase/fund-flows.sql) once (after the two migrations above). It adds:

- `withdrawal_requests` (RLS: users insert/read their own pending requests; admins read all) and the `approve_withdrawal` / `reject_withdrawal` RPCs. Approving locks the request and profile, rejects the payout if the balance is insufficient, debits the balance, writes a `balance_logs` row, and marks the request approved.
- `resend_manual_deposit`, which returns an owner's rejected deposit to the pending queue.

In live mode the Withdraw tab asks only for an M-Pesa number — no card or bank options — and shows “awaiting confirmation” until an admin approves it in `/admin/withdrawals`. Users can refresh the wallet, see pending and rejected requests inline, and receive notifications when a request changes state.

Put real values in `.env.local` (gitignored). In production, add the same variables under Vercel → Project → Settings → Environment Variables. Never prefix the service-role key with `NEXT_PUBLIC_`.

Run the `deposit_intents` table and `finalize_deposit` function from `supabase/schema.sql` before the first live deposit. The file is idempotent; re-run it after pulling schema changes (it adds `deposit_intents.credit_amount`).

### Deploying to Vercel

Add these under Vercel → Project → Settings → Environment Variables (Production and Preview), then redeploy:

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Your project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable / anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only secret key (never `NEXT_PUBLIC_`) |
| `NEXT_PUBLIC_DATA_MODE` | `live` (or `demo`) |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_ENVIRONMENT`, `MPESA_CALLBACK_SECRET` | As above |
| `NEXT_PUBLIC_APP_URL` | `https://your-domain` |
| `NEXT_PUBLIC_USD_KES_RATE` | `129` (or your rate) |
| `NEXT_PUBLIC_MPESA_TILL_NUMBER` | Your till number for manual deposits |

- `NEXT_PUBLIC_APP_URL` can be omitted on Vercel: the callback URL then derives from `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL`. Set it explicitly when you use a custom domain.
- Safaricom must be able to reach the deployment. Disable Vercel **Deployment Protection** for the domain you test — protected deployments answer `401` and callbacks never arrive.
- Add the deployed origin to Supabase → Authentication → URL Configuration (Site URL and Redirect URLs) so email links point at the right domain.
- Redeploy after changing any `NEXT_PUBLIC_*` variable: those are inlined at build time.

### Testing against sandbox

- Sandbox shortcode is `174379`; test MSISDN is `254708374149`; the sandbox PIN is documented in the Daraja portal.
- Set `MPESA_ENVIRONMENT=sandbox` and use the sandbox consumer key/secret/passkey.
- Safaricom must reach the callback URL over the public internet, so localhost will not work. Start a tunnel (e.g. `ngrok http 3000`), set `NEXT_PUBLIC_APP_URL` to the tunnel's HTTPS URL, restart the dev server, then deposit from the modal.
- Watch the server logs: the callback logs the checkout id and outcome (`completed`, `already_completed`, `mismatch`, `failed`) — never full phone numbers or credentials.

### Switching to production

1. Set `MPESA_ENVIRONMENT=production`.
2. Replace all four Daraja credentials (consumer key/secret, shortcode, passkey) with live values.
3. Update `NEXT_PUBLIC_APP_URL` (and its Vercel env var) to the deployed HTTPS origin, then redeploy.
4. Make a small real deposit to confirm the callback lands and the intent reaches `completed`.

### Rotating the callback secret without downtime

1. Generate a new secret with `openssl rand -hex 32`.
2. Set it in Vercel → Environment Variables and redeploy. The route compares the URL token to the env value, so callbacks for in-flight intents that still carry the old token return 404. Safaricom retries callbacks; if you need to accept both during the window, temporarily have the route accept the previous secret too.
3. Reconcile any pending intents whose callbacks were rejected during the switch.

### Security notes

- The callback is public. Three layers protect it: the `?token=` shared secret (constant-time comparison; mismatch returns 404), the body-shape guard, and the `deposit_intents` idempotency check.
- `finalize_deposit` is `security definer` with `EXECUTE` revoked from `anon`/`authenticated` — only the service role (server) can credit balances.
- Deposit attempts are rate limited to 3 per user per 10 minutes in memory; move this to Upstash Redis (or similar) before production.
- No component imports `lib/mpesa/**`; only the server action and the callback route do.

---

## Dark / light mode

The UI ships with a persisted light and dark theme, implemented with [`next-themes`](https://github.com/pacocoursey/next-themes).

- `components/theme-provider.tsx` wraps the app in `ThemeProvider` (`attribute="class"`, `defaultTheme="dark"`, system preference available from Settings).
- The toggle (`components/theme-toggle.tsx`) appears in the landing navbar, auth header, and dashboard topbar. It reads `resolvedTheme` and switches between `dark` and `light`, and the choice is stored in `localStorage` under `theme`.
- All brand, panel, line, loss, and chart colors are CSS variables defined for `:root` (light) and overridden in `.dark`, so components use semantic classes (`bg-panel`, `text-muted-foreground`, `border-line`) rather than hard-coded hex values.
- The auth brand panel is intentionally scoped with `dark` so it stays dark in both themes.
- The candlestick chart (`components/charts/price-chart.tsx`) and the SVG mini-candles/empties select their palettes from the active theme, re-rendering when it changes.
- `components/ui/toaster.tsx` passes the resolved theme to Sonner so toasts match the page.

---

## Auth behavior

- Routes: `/signup`, `/login`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/auth/signout` (POST).
- The root `proxy.ts` (Next 16's renamed middleware convention) refreshes the Supabase session on every request and protects `/dashboard/*`.
- `next` redirect targets are sanitized (`lib/auth/paths.ts`) to allow only same-origin paths.
- Password minimum is 8 characters, validated client-side and enforced by Supabase.
- Error messages are human-readable but never reveal whether an account exists:
  - login failures → "Incorrect email or password."
  - signup / reset requests → the same "check your email" screen whether or not the address is registered
  - wrong password, unconfirmed email, rate limiting, and duplicates each map to a distinct neutral message in `lib/auth/errors.ts`
- Sign out is a POST route that clears cookies on the redirect response.
- Passwords and tokens are never logged.

### Accessibility

- Every input has a label; invalid fields set `aria-invalid` and are linked to their error text with `aria-describedby`.
- Inline errors use `role="alert"`; focus moves to the first invalid field on submit.
- Dialogs, dropdowns, tooltips, and checkboxes use Radix primitives and support keyboard navigation.
- Decorative charts have accessible labels; a skip link jumps to `#main`.
- `prefers-reduced-motion` disables marquee/pulse animations and turns the ticker into a scrollable strip.

---

## Project structure

```
app/
  api/candles/route.ts          # server-side OANDA proxy (optional)
  auth/callback/route.ts        # PKCE code + token_hash exchange
  auth/signout/route.ts         # POST sign-out, clears session cookies
  dashboard/                    # protected shell + overview/markets/wallet/history/settings
  legal/                        # terms, privacy, contact (server action)
  login|signup|forgot-password|reset-password/
  layout.tsx                    # Geist fonts, Toaster, metadata
  page.tsx                      # landing page
  icon.png                      # Xelon Market favicon (XM monogram)
components/
  auth/                         # auth shell + forms + social buttons
  dashboard/                    # sidebar, topbar, summary, watchlist, chart, trade ticket, views, modals
  landing/                      # navbar, hero, ticker, tiers, markets table, footer
  legal/                        # contact form
  charts/                       # lightweight-charts wrapper + SVG mini candles
  ui/                           # shadcn-style primitives (button, input, dialog, …)
  theme-provider.tsx            # next-themes provider
  theme-toggle.tsx              # dark/light toggle button
  wordmark.tsx                  # reusable Xelon Market wordmark
lib/
  auth/                         # error mapping + redirect sanitizing
  hooks/                        # useMarketData/useExecution/useAccount + news, calendar, storage, flash
  services/                     # typed adapters: types.ts, index.ts, demo/, live/
  mock/                         # markets, account, OHLC
  trading/                      # types + pip/margin/P&L math
  supabase/                     # browser/server clients, env, middleware
public/brand/                   # XM mark + Xelon Market hero banner
supabase/schema.sql
proxy.ts
```

Design tokens live in `app/globals.css` as HSL CSS variables with light values in `:root` and dark overrides in `.dark`, exposed through `tailwind.config.ts` (`brand`, `panel`, `line`, `loss`, …). The palette is a bold yellow-on-dark trading look: accent `#FFCF01` (black text on yellow, darker gold `#996F00` for brand text in light mode), dark base `#070E20`, panels `#101A31`, light base `#FAFAFA`, negative `#FF5A5A` (dark) / `#D02B2B` (light), text `#F5F7FA` / muted `#8A93A6`, borders `#1C2540`.

---

## Known limitations

- Auth is wired to Supabase through `@supabase/ssr`. Add your project URL and anon/publishable key to `.env.local`, run `supabase/schema.sql` once, and confirm your project's email settings (signup requires email confirmation unless disabled in the Supabase dashboard).
- In `demo` mode, trading state (balance, positions, history, favorites, notification reads) lives in the browser's `localStorage`; it is per-device and resets when site data is cleared. It is not synced across tabs.
- Demo quotes are generated locally per browser tab, so two tabs will not agree on prices. In `live` mode a single Deriv stream is shared by every component on the page.
- Live mode streams quotes and reads `profiles.balance`, `positions`, and `trade_history` from Supabase (read-only for now). Order execution and payments are intentionally disabled and surface the two live-mode toasts. News/calendar feeds are best-effort and may be unavailable.
- No real order execution, KYC, admin panel, or payments — by design.