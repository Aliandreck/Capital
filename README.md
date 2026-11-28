# capitalT

**Trade the world's markets.**

A production-quality Phase 1 frontend prototype for a forex/CFD trading platform. Built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase auth. All market data is simulated client-side; there is no broker connection and no real money anywhere in this project.

> **Prototype — simulated data. No real trading.** Every account, balance, position, and price in the UI is illustrative.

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
| Profiles table + RLS | **Real** — schema provided in `supabase/schema.sql` |
| Session persistence ("Remember me" = 30-day cookie) | **Real** |
| Prices, spreads, 24h changes | **Mocked** — random walk in [`lib/hooks/use-mock-prices.ts`](lib/hooks/use-mock-prices.ts), seeded from [`lib/mock/markets.ts`](lib/mock/markets.ts). Ticks every 2.4s, clamped to visible precision so the layout never shifts. |
| Candlestick history | **Mocked** — deterministic OHLC generator in [`lib/mock/ohlc.ts`](lib/mock/ohlc.ts) |
| Account balance, margin, equity, P&L | **Mocked** — static values in [`lib/mock/account.ts`](lib/mock/account.ts) |
| Watchlist, notifications | **Mocked** |
| Quick Trade order ticket | **UI only** — Buy/Sell submits a toast. No order is sent anywhere. Stop loss / take profit inputs are decorative. |
| Deposit / Withdraw | **Disabled** — tooltip explains deposits are unavailable in the prototype |
| Google / Apple sign-in | **Disabled** — shown with "Coming soon"; OAuth flows are out of scope |
| Markets, Trade, Wallet, Positions, Settings pages | **Placeholder nav** — "Soon" badge + toast |
| Admin, KYC, payments, live broker API, WebSocket feed | **Out of scope for Phase 1** |

### Mock data files

All simulated data lives in one place, marked `// MOCK — replace with real feed`:

- `lib/mock/markets.ts` — 8 instruments (metadata + starting quotes)
- `lib/mock/account.ts` — demo account summary and notifications
- `lib/mock/ohlc.ts` — deterministic candle generator
- `lib/hooks/use-mock-prices.ts` — client-side quote simulation

### Phase 2

The intended next step is swapping `useMockPrices` for the OANDA demo API. The consuming UI reads quotes through `MarketProvider` / `useMarkets()`, so the feed can be replaced behind that boundary without touching dashboard components.

---

## Dark / light mode

The UI ships with a persisted light and dark theme, implemented with [`next-themes`](https://github.com/pacocoursey/next-themes).

- `components/theme-provider.tsx` wraps the app in `ThemeProvider` (`attribute="class"`, `defaultTheme="dark"`, system detection off).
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
  auth/callback/route.ts        # PKCE code + token_hash exchange
  auth/signout/route.ts         # POST sign-out, clears session cookies
  dashboard/                    # protected shell, loading skeleton
  login|signup|forgot-password|reset-password/
  layout.tsx                    # Geist fonts, Toaster, metadata
  page.tsx                      # landing page
  icon.svg                      # capitalT favicon
components/
  auth/                         # auth shell + forms
  dashboard/                    # sidebar, topbar, summary, watchlist, chart, quick trade
  landing/                      # navbar, hero, ticker, tiers, markets table, footer
  charts/                       # lightweight-charts wrapper + SVG mini candles
  ui/                           # shadcn-style primitives (button, input, dialog, …)
  market-provider.tsx           # shared mock quote context
  theme-provider.tsx            # next-themes provider
  theme-toggle.tsx              # dark/light toggle button
  wordmark.tsx                  # reusable capitalT wordmark
lib/
  auth/                         # error mapping + redirect sanitizing
  hooks/use-mock-prices.ts      # simulated live feed
  mock/                         # markets, account, OHLC
  supabase/                     # browser/server clients, env, middleware
supabase/schema.sql
proxy.ts
```

Design tokens live in `app/globals.css` as HSL CSS variables with light values in `:root` and dark overrides in `.dark`, exposed through `tailwind.config.ts` (`brand`, `panel`, `line`, `loss`, …). The palette is a bold yellow-on-dark trading look: accent `#FFCF01` (black text on yellow, darker gold `#996F00` for brand text in light mode), dark base `#070E20`, panels `#101A31`, light base `#FAFAFA`, negative `#FF5A5A` (dark) / `#D02B2B` (light), text `#F5F7FA` / muted `#8A93A6`, borders `#1C2540`.

---

## Known limitations

- Auth is wired to Supabase through `@supabase/ssr`. Add your project URL and anon/publishable key to `.env.local`, run `supabase/schema.sql` once, and confirm your project's email settings (signup requires email confirmation unless disabled in the Supabase dashboard).
- The dashboard is a single overview screen; secondary nav items are intentional placeholders.
- Mock quotes are generated locally per browser tab, so two tabs will not agree on prices.
- No real order execution, deposits/withdrawals, KYC, admin panel, payments, or broker/WebSocket integration — by design.