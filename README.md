# KHQR Checkout Demo

A small full-stack checkout that shows a real, scannable **Bakong KHQR** code and detects the payment automatically. Scan it with ABA, ACLEDA or any KHQR-enabled banking app, pay, and the page flips to "Payment received" without a manual refresh.

It is a practice project built to learn how KHQR and the Bakong payment-check API fit together, so the scope is deliberately small.

## How it works

```mermaid
sequenceDiagram
    participant U as Browser (React)
    participant A as API (Express)
    participant B as Bakong API
    participant P as Payer's bank app

    U->>A: POST /orders { productId }
    A->>A: Look up price, build KHQR + md5, expiry = +5 min
    A-->>U: order { id, qr, amount, expiresAt }
    U->>U: Render QR code, start countdown

    P->>P: Scan QR, confirm payment

    loop every 3 s while pending
        U->>A: GET /orders/:id
        opt at most once per 15 s per order
            A->>B: check_transaction_by_md5(md5)
            B-->>A: not paid yet / transaction found
        end
        A-->>U: status: pending | paid | expired
    end

    U->>U: Show "Payment received" or "QR expired"
```

Key points:

- **The server owns the price.** The client only sends a product id, so the amount in the QR can't be tampered with.
- **The QR's MD5 is the link to the payment.** Bakong records the transaction against that hash, and the API asks for it by MD5.
- **Status changes lazily.** There are no background jobs. `pending` becomes `paid` or `expired` when the order is polled. A payment that arrives just before expiry still counts.
- **The API's Bakong token never reaches the browser.**

## Stack

| Part | Choice |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, react-router, `qrcode.react` |
| Backend | Node, Express 5, TypeScript (run with `tsx`) |
| KHQR | [`bakong-khqr`](https://www.npmjs.com/package/bakong-khqr) |
| Storage | In memory (orders are lost on restart) |

## Project structure

```
apps/
  api/   Express API: orders, KHQR generation, Bakong payment check
  web/   React app: checkout page and QR / status page
```

## Run it locally

Requires Node and a Bakong account with an account id (`name@bank`). To check payments for real you also need a Bakong API token.

```bash
# 1. API
cd apps/api
cp .env.example .env     # then fill in your values
npm install
npm run dev              # http://localhost:3000

# 2. Web (in another terminal)
cd apps/web
npm install
npm run dev              # http://localhost:5173
```

The Vite dev server proxies `/api/*` to the API, so no extra frontend config is needed.

### API environment variables

| Variable | Purpose |
| --- | --- |
| `MERCHANT_ACCOUNT_ID` | Your Bakong account id, e.g. `name@bank` |
| `MERCHANT_NAME`, `MERCHANT_CITY` | Shown in the payer's app. Keep them short, plain ASCII |
| `BAKONG_TOKEN`, `BAKONG_API_URL` | Token and base URL for the Bakong API |
| `BAKONG_CHECK` | `on` calls Bakong to check payments. Anything else never calls it |
| `PORT`, `CORS_ORIGIN` | Optional. Defaults: `3000` and `http://localhost:5173` |

The API refuses to start if the merchant values are missing, or if checking is on without a token.

### Testing without spending a Bakong call

Leave `BAKONG_CHECK=off` and simulate a payment (development only):

```bash
curl -X POST http://localhost:3000/dev/orders/<order-id>/pay
```

For a real test, set `BAKONG_CHECK=on`, create a 100 KHR order and pay it from a different account.

## API

| Method and path | Description |
| --- | --- |
| `POST /orders` | Body `{ "productId": "coffee" }`. Creates an order and returns the QR |
| `GET /orders/:id` | Returns the order and its status. Polled by the web app |
| `POST /dev/orders/:id/pay` | Dev only. Marks a pending order as paid |
| `GET /health` | Liveness check |

## Working within Bakong's free limit

An individual Bakong token allows about **100 payment checks per day**, so the API is built around that:

- Each order is checked at most once every 15 seconds, so about 20 calls over its 5-minute life.
- A daily budget stops checks at 90 calls. The count is saved to a file so restarting the server doesn't reset it.
- If Bakong reports its own daily limit, checks pause for an hour.
- The web app stops polling while the browser tab is hidden.
- Amount and currency in the Bakong response are verified before an order is marked paid.

## Things I learned and worked around

- **`bakong-khqr` has a CRC bug.** Its `crc16` uses an undeclared variable, which throws in strict ES modules, and the library still returns `status.code 0` with an error object in place of the QR. The API sets `globalThis.c = 0`, checks that the QR is a string, and re-validates the checksum itself. The symptom was ABA saying "invalid QR".
- **The package is CommonJS with incomplete typings.** The real exports sit under `default` and `IndividualInfo` is typed as an interface only.
- **Polling vs. a quota.** Polling the browser every 3 seconds is fine as long as the expensive Bakong call is rate-limited separately on the server.

## Known limitations and ideas

- Orders live in memory. A restart loses them, including paid ones. SQLite would be the next step.
- Only one hard-coded product (`coffee`, 100 KHR).
- Payment is detected by polling. A production setup would use Bakong's production API access and webhooks.
- Possible next steps: idempotency for order creation, a mobile deeplink button, rate limiting on `POST /orders`, and automated tests.
