# The server

One Node process with its built-in SQLite. `server/app.ts` takes the requests and puts the parts together: `people.ts` (accounts, sign-in, saves, friends, clubs, classes), `boards.ts` (scores, tables, duels), `pay.ts` (test sales), `admin.ts` (the owner), `live.ts` (matches, see `multiplayer.md`), `config.ts`, `migrations.ts`. It is not online anywhere.

## Run it

    ZB_MODE=test npm run server                         # prints login codes, makes pretend sales
    VITE_ZB_API=http://127.0.0.1:8787 npm run dev
    npm run server:tool -- seed dev.db                  # 50 fictional players, ten days of results

Modes: `development` (the default; sells nothing), `test` (development with printed codes and pretend sales), `staging`, `production`. The last two refuse to start without a long `ZB_ADMIN`, `ZB_ADMIN_TOTP`, https in `ZB_ORIGINS` and `ZB_SELF`, or with the other one's database. Variables: `server/README.md`.

## Calls

`docs/openapi.json` names every call with what it takes and gives (OpenAPI 3.1). `npm run api:types` makes the game's types out of it (`src/net/api.gen.ts`), and the server tests fail when a call, an answer or the made file differs from it.

Everything is under `/v1/`, JSON in and out. A refusal is `{ "error": "<code>", "id": "<request>" }`; the codes do not change and the game translates them (`why()` in `src/accountDesk.ts`). `X-Request-Id` is in every answer and in the log line: id, method, first path words, status, time. Never a token, an address or words anybody wrote.

`Idempotency-Key` on any signed-in write gives the first answer again for a day. Bodies may be gzip; 600 KB unfolded at most, a save 500 KB. There are limits per minute for every address, and tighter ones for sign-in, codes, saves, scores, friends, reports.

Signing in uses a token in the `Authorization` header, kept by the game in its own storage. No cookies, so other sites cannot use it behind the player's back. The server keeps a SHA-256 of it. Ninety days without use ends it.

Google and Apple: code flow with state, nonce and, for Google, PKCE. The provider sends the browser to `<ZB_SELF>/v1/auth/<name>`, which sends it home with a word that works once within two minutes. Tested against a stand-in on this machine, never against the real ones: that needs the owner's developer accounts. Tying a new way in signs every other device out. There is no password to lose.

## What is kept, and how long

| What | How long |
|---|---|
| account, save and five older saves, scores, clubs, classes, friends, receipts | until the player deletes the account |
| a guest nobody opened | 400 days |
| sign-in | 90 days without use |
| login codes | 10 minutes |
| errors / speed figures / play counts | 90 / 180 / 400 days |
| matches | stay for the other players; the name of somebody who left becomes "—" |

`GET me/export` holds every table that names a person; a test walks the tables and fails when a new one is forgotten. `DELETE me` removes the rows at once, also tested table by table. Backups still hold them until they are thrown away. Target photographs are never sent; they stay on the computer.

## Saves

The game sends its save twenty seconds after the last change and when the page closes, if "send by itself" is on. A save carries the number it was made from. If the server has a later one, nothing is written over and the player chooses; the one that loses is among the five older saves.

## Tables

The score is counted from the holes. Results shot with the correction advice on stand in their own table. Order: points, tighter group, who was first. Pages are kept ten seconds and dropped when a result comes in. The day's wind and distance come from the day's number on both sides, so there is no seed to swap.

What the server cannot see: whether the holes of a daily course came from a real aim. It checks count, pace, face and too small groups. Online matches are different: there the server flies every bullet itself, and every hour it flies twenty old matches again. A strange result waits for a person; nobody is thrown out by a rule.

## The owner's pages

`/admin`: password and six digits from an authenticator app (RFC 6238), thirty minutes. Results to look at, appeals, reports, numbers, test sales, the switch that stops all buying. Opening a person's details asks for a reason, and both go into the log.

## Backup

    npm run server:tool -- backup live.db copy.db       # while the server runs
    npm run server:tool -- check copy.db                # integrity, row counts, and a server that starts on it

Tried here on the fictional database: 50 players and 500 results in, the same out, and the server started. Other tools: `rebuild` counts all scores again, `reset-staging` works only on a file with "staging" in its name and sets the old one aside, `reset-sales <db> <player>`.

Migrations only add. A server of the version before keeps running on a database that is one step ahead, so two versions can run side by side during a change.

## Speed

A hundred people, each saving (20 KB) and reading the table every three seconds, one machine with four cores that had other work too, no network between: 1000 saves, half within 2.3 ms, 95% within 5.3, worst 35; 1000 tables, 0.9 / 2.8 / 10.7 ms; none refused. This says nothing about a rented server or a real line.

## Sales

`src/data/tiers.ts` holds tiers, prices, tax, grace and refund days. Prices are a guess for the owner to decide. `SELLING` is false: nothing in the game is locked.

- Only `sk_test_` keys are taken; a live key stops the server at start, and events marked live are refused. Real sales would need a change of code.
- The price comes from the list on the server. Access opens from a signed event or from our own question to the payment company, once per event.
- A failed renewal leaves Pro open for 14 days. Refunds close it. Saves are never touched.
- Without a connection the game believes a note signed by the server for up to 14 days.
- `checkout` in `/admin` stops all buying.

Tested against a stand-in for Stripe, not against Stripe's own sandbox: there is no account yet.
