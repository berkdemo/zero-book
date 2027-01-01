# Online matches

One WebSocket per player at `/v1/live` on the API server (`server/live.ts`, library `ws`). Both ends share `src/net/match.ts`: settings, messages, wind and the shot. No DOM, no three.js, so it can move to Unreal with the rest.

## Run it here

    npm run build:server
    ZB_MODE=test npm run server
    VITE_ZB_API=http://127.0.0.1:8787 npm run dev

Open two windows, go to **Çevrimiçi**, open a room in one and type its code in the other. Without `VITE_ZB_API` the page does not exist and the game plays alone as before. `VITE_ZB_REGIONS="Avrupa=https://eu.example,Amerika=https://us.example"` offers several servers and picks the quickest.

## Who decides what

- The server draws the seed and the start time. Wind comes from seed and time, so nobody is sent any wind.
- The game sends where the reticle was and the turret clicks. The server flies the bullet, adds the rifle's spread from seed, seat and shot number, and counts the points. A score is never asked for.
- The game flies the same bullet at once, so the shot does not wait for the line. If the server's hole differs by more than a millimetre, the sheet is drawn again from the server.
- The server cannot know whether a hand or a program moved the reticle. Its checks are pace, turn, number of shots, turret range and one answer per shot number.

## Rooms

Eight seats and eight onlookers. Codes of six letters; the host can replace a code, and the old one stops working. Five wrong passwords from one address close the door to it. An empty room goes after a minute, an idle lobby after ten.

A lost line keeps its seat for sixty seconds. In a private match with turns the clock stands meanwhile. The host's rights go to the next player.

Results are written to the database before anybody is told. Running matches are written after every shot, so a restart gives them back.

Several servers on one database find each other's rooms through the table `live` and send players over. With SQLite that means one machine; for more, the same tables must move to a shared database. This was tested with two servers in one test, not on two machines.

## Messages

`readToServer` turns away everything that is not in the list. `PROTOCOL` must go up when a message changes its meaning; an older game is then told to reload. Players see only names and seat numbers, never account ids.

## Deploy

Not deployed anywhere. It needs a host with TLS in front (`wss://`), one process, the variables of `server/README.md`, and `ZB_ORIGINS` set to the game's address. `SIGTERM` stops new matches, lets running ones end, then closes. `/v1/health` says it runs, `/v1/ready` whether it takes players, `/v1/live-numbers` (admin token) what it is doing.

## Load

`npm run load -- --bots 100 --minutes 30` against a running server. Results: `docs/multiplayer-load-test.md`.
