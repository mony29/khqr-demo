# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

A personal practice project: a mini checkout that shows a real, scannable Bakong KHQR so another bank app can pay the merchant. Goal is "get it working first, no over-engineering". [apps/FEATURES.md](apps/FEATURES.md) holds the project flow, phases and a known-issues table (it is a work log and may lag the code; it still describes a frontend-only setup, but the API in `apps/api` now exists).

No root `package.json`: `apps/api` and `apps/web` are separate npm projects, each with its own `node_modules`. There is no shared package; `apps/api` and `apps/web` each define their own order types. There is no test runner configured.

## Commands

```bash
# API (Express, port 3000)
cd apps/api && npm run dev        # tsx watch src/server.ts
npx tsc --noEmit                  # type check (no build/lint script)

# Web (Vite, http://localhost:5173)
cd apps/web && npm run dev
npm run build                     # tsc -b && vite build
npm run lint                      # eslint .
```

Run both for the full flow. Vite proxies `/api/*` to `http://localhost:3000` (prefix stripped), so the frontend calls `/api/orders`.

Env files (gitignored; copy `apps/api/.env.example`): the API needs `MERCHANT_ACCOUNT_ID` (Bakong `name@bank`), `MERCHANT_NAME`, `MERCHANT_CITY`, optional `BAKONG_TOKEN` and `BAKONG_API_URL`, `PORT`. Restart the dev server after changing `.env`.

## Architecture

Server-authoritative order flow. The client sends only a `productId`; the API owns prices (`PRODUCTS` in [apps/api/src/orders/products.ts](apps/api/src/orders/products.ts)), generates the QR, and decides status.

- `POST /orders` → creates an in-memory `Order` (a `Map`, lost on restart) with a KHQR string, its `md5`, and `expiresAt` (5 min).
- `GET /orders/:id` → the web app polls this. Status transitions (`pending` → `paid` | `expired`) happen lazily inside `getOrder`, not on a timer. Paid is checked before expiry so a late-but-in-time payment counts.
- Payment detection: `checkPaid` ([apps/api/src/bakong/client.ts](apps/api/src/bakong/client.ts)) calls Bakong `check_transaction_by_md5` with the order's md5. The free individual token is limited to 100 calls/day, so `orders/order.service.ts` rate-limits per order (`MIN_CHECK_INTERVAL_MS`) and `bakong/budget.ts` keeps its own daily budget (`DAILY_BUDGET`), and pauses for an hour on Bakong `errorCode 17`. Bakong's "not paid yet" reply is `responseCode 1, errorCode 1`. Keep these guards intact when changing polling.
- `POST /dev/orders/:id/pay` (non-production only) fakes a payment so the flow is testable without a token.
- Web: React 19 + react-router; `CheckoutPage` → `QRPage` (renders the QR with `qrcode.react`). API client is [apps/web/src/lib/api.ts](apps/web/src/lib/api.ts); its `Order` type is duplicated by hand from the API's `PublicOrder`.

## Gotchas

- `bakong-khqr` is CommonJS with broken typings and a CRC bug (`crc16` uses an undeclared variable `c`). [apps/api/src/khqr/generate.ts](apps/api/src/khqr/generate.ts) works around it by unwrapping `default`, setting `globalThis.c = 0`, and re-validating the checksum itself. The library returns `status.code 0` even for broken QRs, so always check `typeof qr === 'string'` plus the CRC.
- The Bakong API token must live only in the API's env, never in a `VITE_` variable.
- Amounts are KHR; test with tiny amounts (100 KHR) paid from a different account.
- `BAKONG_CHECK=on` is required for the API to really call Bakong; any other value disables it (use the dev pay endpoint). `config/env.ts` loads dotenv and `assertEnv()` fails fast at startup.
- API returns `PublicOrder` (no md5/internal timestamps). Order types live in `orders/order.types.ts` (api) and `src/types/order.ts` (web) (api: `Order`, `PublicOrder`; web: `Order`), kept in sync by hand.
- TypeScript differs between apps (API ^7, web ^6); web needs `legacy-peer-deps` for typescript-eslint if reinstalling.
