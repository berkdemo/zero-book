# API server

Node 22 and its built-in SQLite, plus `ws` for the matches. How it works: `docs/backend.md`.

    ZB_MODE=test npm run server        # http://127.0.0.1:8787/v1/health
    VITE_ZB_API=http://127.0.0.1:8787 npm run dev

| Variable | Meaning |
|---|---|
| `ZB_DB` | database file |
| `ZB_ORIGINS` | addresses the game is served from, comma separated |
| `ZB_ADMIN`, `ZB_ADMIN_TOTP` | password and base32 secret of the authenticator for `/admin` |
| `ZB_SELF`, `ZB_GAME` | this server's own address, and the game's |
| `ZB_TRUST_PROXY=1` | read the caller's address from the proxy in front. Only with a proxy that sets it. |
| `ZB_GOOGLE_ID`, `ZB_GOOGLE_SECRET` | sign-in with Google; the return address is `<ZB_SELF>/v1/auth/google` |
| `ZB_APPLE_ID`, `ZB_APPLE_TEAM`, `ZB_APPLE_KEY_ID`, `ZB_APPLE_KEY` | sign-in with Apple |
| `ZB_STRIPE_KEY`, `ZB_STRIPE_HOOK`, `ZB_STRIPE_PRICES` | Stripe's test side only; prices as `pro-month=price_…,pro-year=price_…` |
| `ZB_PLAYERS` | players at once in online matches, 160 if not given; the rest wait in line |
| `ZB_NODE` | this server's own `wss://` address, only when several servers share one database |
| `ZB_STOP_MS` | how long running matches may finish after a stop signal, 120000 if not given |
| `ZB_MODE=test` | prints login codes on the console and books pretend sales. Never on a public server. |

Not online anywhere. Before it is: a host with HTTPS in front, a mail service in `mail`, backups, the legal texts.

Online matches: see `docs/multiplayer.md`.
