# Local Development Guide

How to run FrankeApply on your machine and test the full Paddle subscription
flow (checkout + webhooks) against `localhost`.

---

## 1. Get the code

Connect the project to GitHub from Lovable (**+** menu → **GitHub** →
**Connect project**), then clone it:

```bash
git clone https://github.com/<your-org>/<your-repo>.git frankeapply
cd frankeapply
```

Or download the ZIP from the Code Editor → **Download codebase**.

---

## 2. Install dependencies

The project uses [Bun](https://bun.sh) (works with npm/pnpm too):

```bash
bun install
```

---

## 3. Create your `.env`

Create a `.env` file in the project root. You can copy values from the
Lovable project's backend settings (Cloud → Secrets) and the existing
`.env` in the repo.

```env
# --- Frontend (Vite, public) ---
VITE_SUPABASE_URL="https://<project-ref>.supabase.co"
VITE_SUPABASE_PUBLISHABLE_KEY="<publishable-anon-key>"
VITE_SUPABASE_PROJECT_ID="<project-ref>"

# Paddle test client token (starts with test_)
VITE_PAYMENTS_CLIENT_TOKEN="test_..."

# --- Server (TanStack server functions) ---
SUPABASE_URL="https://<project-ref>.supabase.co"
SUPABASE_PUBLISHABLE_KEY="<publishable-anon-key>"
SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"

# Paddle gateway auth
LOVABLE_API_KEY="<lovable-api-key>"
PADDLE_SANDBOX_API_KEY="<paddle-sandbox-key>"
PAYMENTS_SANDBOX_WEBHOOK_SECRET="<webhook-signing-secret>"

# Optional: live equivalents if you want to test live mode locally
# PADDLE_LIVE_API_KEY="..."
# PAYMENTS_LIVE_WEBHOOK_SECRET="..."
```

> The `VITE_*` vars are baked into the browser bundle. The non-VITE ones
> are read by server functions only and never reach the client.

---

## 4. Start the dev server

```bash
bun run dev
```

The app is now at **http://localhost:8080**.

You can already:
- Sign in / sign up
- Open Settings → Upgrade and see the Paddle test checkout overlay
- Pay with test card `4242 4242 4242 4242`, any future expiry, any CVC

What **won't** work yet: Paddle's webhook can't reach `localhost`, so the
`/api/public/payments/webhook` handler will never fire and subscription
state won't update from a real Paddle event. The next steps fix that.

---

## 5. Expose localhost with ngrok

Install [ngrok](https://ngrok.com/download) and authenticate it (one-time):

```bash
ngrok config add-authtoken <your-ngrok-token>
```

In a second terminal, while `bun run dev` is running, start a tunnel:

```bash
ngrok http 8080
```

ngrok prints a public HTTPS URL like:

```
Forwarding   https://abcd-1234.ngrok-free.app -> http://localhost:8080
```

Copy that URL — you'll point Paddle at it next. Leave ngrok running; if
you stop it, the URL changes on the next run (unless you have a reserved
domain).

---

## 6. Point the Paddle test webhook at your tunnel

Open the Paddle sandbox dashboard:
**https://sandbox-vendors.paddle.com** → **Developer Tools** →
**Notifications**.

Find the existing notification destination (the one Lovable set up).
Edit it and replace the URL with your ngrok URL plus the webhook path
and the `env=sandbox` query param:

```
https://abcd-1234.ngrok-free.app/api/public/payments/webhook?env=sandbox
```

Keep the same secret and the same subscribed events:
- `subscription.created`
- `subscription.updated`
- `subscription.canceled`
- `transaction.completed`
- `transaction.payment_failed`

Save.

> ⚠️ This redirects the **test** webhook away from your Lovable preview
> while you're developing locally. When you're done, switch the URL back to
> `https://project--81ce240c-6705-40e1-9657-be3b3a453dc7-dev.lovable.app/api/public/payments/webhook?env=sandbox`
> so the preview keeps receiving test events. **Never** point the live
> webhook at ngrok.

---

## 7. Test the full flow end-to-end

1. In the browser at `http://localhost:8080`, go to Settings → Upgrade.
2. Complete checkout with `4242 4242 4242 4242`.
3. In the ngrok terminal you should see `POST /api/public/payments/webhook`
   return `200`.
4. In your dev-server terminal you should see logs from the webhook
   handler (e.g. `subscription.created`).
5. Inspect the ngrok web UI at **http://127.0.0.1:4040** to replay
   requests, view raw headers, and debug signature verification.

---

## 8. Useful test scenarios

| What to test            | How                                                                                               |
| ----------------------- | ------------------------------------------------------------------------------------------------- |
| Successful payment      | Card `4242 4242 4242 4242`                                                                        |
| 3D Secure flow          | Card `4000 0000 0000 3220`                                                                        |
| Declined card           | Card `4000 0000 0000 0002`                                                                        |
| Failed renewal (dunning)| Card `4000 0027 6000 3184`, then fast-forward `next_billed_at` in the Paddle dashboard            |
| Replay a webhook        | Paddle dashboard → Notifications → click event → **Replay**                                       |

---

## 9. Switching back to Lovable preview

When you're done developing locally:

1. Stop `ngrok` and `bun run dev`.
2. In the Paddle sandbox dashboard, change the webhook URL back to the
   Lovable preview URL shown above.
3. The Lovable preview will resume receiving test webhook events.

---

## Troubleshooting

- **Webhook returns 401 / signature error** — the secret in your `.env`
  doesn't match the one configured on the Paddle destination. Copy
  `PAYMENTS_SANDBOX_WEBHOOK_SECRET` from Lovable Cloud → Secrets exactly.
- **Checkout overlay never appears** — `VITE_PAYMENTS_CLIENT_TOKEN` is
  missing or doesn't start with `test_`.
- **`Price not found: premium_monthly`** — `PADDLE_SANDBOX_API_KEY` or
  `LOVABLE_API_KEY` is missing/invalid; the server function can't reach
  the Paddle gateway.
- **ngrok URL changes every restart** — that's normal on the free plan.
  Update the Paddle destination URL each time, or upgrade ngrok for a
  reserved domain.
- **CORS errors on `/api/public/*`** — the route already returns from
  same-origin; CORS issues usually mean you hit `localhost:8080` from a
  page served on a different port. Use the ngrok URL end-to-end.
