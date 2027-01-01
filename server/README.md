# API server

Node 22 and its built-in SQLite; no other packages.

    ZB_MODE=test npm run server        # http://127.0.0.1:8787/v1/health
    VITE_ZB_API=http://127.0.0.1:8787 npm run dev

| Variable | Meaning |
|---|---|
| `ZB_DB` | database file |
| `ZB_ORIGINS` | addresses the game is served from, comma separated |
| `ZB_ADMIN` | token for `GET /v1/stats` (funnel, return rate, GPU speed, errors, scores to look at) |
| `ZB_PLAYERS` | players at once in online matches, 160 if not given; the rest wait in line |
| `ZB_NODE` | this server's own `wss://` address, only when several servers share one database |
| `ZB_STOP_MS` | how long running matches may finish after a stop signal, 120000 if not given |
| `ZB_MODE=test` | prints login codes on the console and books pretend sales. Never on a public server. |

Not online anywhere. Before it is: a host with HTTPS in front, a mail service in `mail`, backups of the database, the legal texts. The rate limit reads the socket address, so a proxy in front needs its forwarded address handled first. Google and Apple sign-in need the owner's developer accounts and are not built.

The server counts scores from the holes and refuses sets that cannot be real. It does not re-run the bullet flight from the player's aim, so a patient cheat can still send believable holes.

Online matches: see `docs/multiplayer.md`.
