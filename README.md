# Drawdown Color Log — backend (v1 slice)

Hosted on your existing Cloudflare Pages project (same repo, same `git push`).
Backend is Cloudflare D1 (SQLite) plus Pages Functions. No new vendor, no new host.

## What this slice does
- One shop account, gated by a passphrase that sets a 30-day session cookie (works across every device after one login).
- Save a color reading, list readings, filter by client and/or material, free-text search, CSV export.
- Operators are told apart by an `operator` initials field on each entry. No per-person logins yet.

## What is NOT in this slice (next up)
- Color-proximity recall (material + nearest target by delta-E 2000). The schema and `target_lab` are already in place for it.
- The Color Log UI and the "Save to log" button on the Drawdown result view.
- Self-signup and the Stripe/Lemon Squeezy entitlement that turns this into the Pro gate.

## File layout (drop into your repo root)
    functions/api/_middleware.js   auth gate for /api/*
    functions/api/login.js         POST { passphrase }
    functions/api/logout.js        POST
    functions/api/entries.js       GET list / POST save
    functions/api/export.js        GET csv
    lib/auth.js                    signed-cookie helpers
    schema.sql                     D1 tables + indexes

## Setup
    # 1. create the database
    npx wrangler d1 create drawdown-colorlog
    #    copy the printed database_id into wrangler.toml (see wrangler-d1-snippet.toml)

    # 2. apply the schema to the live DB
    npx wrangler d1 execute drawdown-colorlog --remote --file=./schema.sql

    # 3. set secrets on the Pages project
    npx wrangler pages secret put SHOP_PASSPHRASE
    npx wrangler pages secret put SESSION_SECRET     # paste a long random string

    # 4. git push. Cloudflare builds the Functions from /functions automatically.

## Smoke test (after deploy)
    # log in, keep the cookie
    curl -i -c cookies.txt -X POST https://drawdown.press/api/login \
      -H 'Content-Type: application/json' \
      --data '{"passphrase":"YOUR_SHOP_PASSPHRASE"}'

    # save a reading
    curl -b cookies.txt -X POST https://drawdown.press/api/entries \
      -H 'Content-Type: application/json' \
      --data '{"client":"Acme","material":"3M IJ180","ink_set":"EcoSol","target_mode":"pantone","target_pantone":"185 C","target_lab":"48.2,72.1,45.0","correction":"C-2,M+3","achieved_de":1.4,"operator":"SB","press":"GRACoL-1","measurement_condition":"M1","note":"second pass"}'

    # list (axis A: client + material)
    curl -b cookies.txt "https://drawdown.press/api/entries?client=Acme&material=3M%20IJ180"

    # export
    curl -b cookies.txt "https://drawdown.press/api/export" -o colorlog.csv

## Notes
- The session is a plain HMAC-signed cookie (no server-side session store), so `SESSION_SECRET` must stay secret and stable. Rotating it logs everyone out, which is the intended kill switch.
- `shop_id` is hard-set to 1 now. When self-signup lands, that becomes the real workspace key and almost nothing else changes.
