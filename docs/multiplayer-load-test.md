# Load test of the match server

`server/load.ts` starts bots that sign in as guests, find a match, aim, fire and finish it over real WebSockets.

Machine: a shared cloud container with 4 cores. Server and bots ran on the same machine, and builds, tests and browsers ran beside them for part of the time. No network between them, so these delays are the server's own, not a player's.

| | 100 bots, 30 minutes | 120 bots, 2 minutes, room for 100 |
|---|---|---|
| inside / waiting | 100 / 0 | 100 / 20 |
| matches started / finished / lost | 1068 / 1068 / 0 | 77 / 77 / 0 |
| shots | 42667 | 2994 |
| server errors | 0 in 131974 messages | 0 in 10120 |
| message there and back: half / 95% / 99% / worst | 0.5 / 2.0 / 4.4 / 45.1 ms | 0.6 / 2.8 / 8.6 / 21.5 ms |
| work per tick: mean / worst | 0.03 / 8.3 ms | 0.07 / 5.8 ms |
| memory: start / end | 93 / 130 MB | 101 / 125 MB |
| sent to each player | 828 bytes a second | 704 bytes a second |

The bots also send a broken message now and then on purpose; 275 and 18 of those were refused.

Limits set beforehand, all met here: no finished match lost, fewer than 0.1% server errors, half of the messages within 100 ms.

Not measured: processor time of the server alone, a rented server, real lines, real players. Memory grew by 37 MB in half an hour; a run of several hours would show whether it settles.

A delay of 100 ms, 30 ms of jitter and lost packets give the same results: `server/live.test.ts`. Two browsers that end on the same scoreboard: `e2e/online.cjs`.
