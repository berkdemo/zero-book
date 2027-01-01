# How much work a picture is

`node e2e/benchmark.cjs [preset] [map,map…]` opens each range at 1280 × 800, goes through the same five views and prints one line per range (`OUT=file` keeps them).

## Counts

Draw calls and thousands of triangles. They do not depend on the graphics card, so they compare ranges and builds.

| Preset | Range | own eye | glass | along the line | down the lane | from behind |
|---|---|---|---|---|---|---|
| high | club | 392 / 1833k | 395 / 3031k | 496 / 1635k | 392 / 1807k | 513 / 1758k |
| high | texas | 388 / 1609k | 395 / 2980k | 463 / 1520k | 374 / 1558k | 497 / 1596k |
| high | wyoming | 364 / 1408k | 370 / 2751k | 457 / 1351k | 364 / 1369k | 483 / 1375k |
| high | appalachia | 266 / 2378k | 346 / 4191k | 417 / 2233k | 347 / 2568k | 432 / 2501k |
| high | arizona | 238 / 1160k | 314 / 1634k | 389 / 1335k | 318 / 1325k | 407 / 1423k |
| high | carpathia | 262 / 1783k | 342 / 3410k | 413 / 1729k | 343 / 1975k | 429 / 1889k |
| high | anatolia | 227 / 1000k | 313 / 1451k | 378 / 1245k | 304 / 1168k | 400 / 1282k |
| high | coast | 231 / 949k | 298 / 1547k | 396 / 1158k | 309 / 1109k | 401 / 1221k |
| high | snow | 242 / 1087k | 332 / 1670k | 407 / 1279k | 328 / 1259k | 426 / 1383k |
| high | tunnel | 157 / 292k | 181 / 280k | 238 / 452k | 195 / 398k | 251 / 452k |
| high | valley | 183 / 950k | 204 / 1341k | 182 / 884k | 195 / 971k | 197 / 1005k |
| medium | club | 313 / 1360k | 392 / 2331k | 494 / 1485k | 375 / 1495k | 518 / 1619k |

Measured on 1 January 2027, before the last change to how SMAA is loaded. The eight ranges below Wyoming were measured later the same day, at `97ba106`, before fluff and dust (one draw call more).

## Time, drawn by the processor

3248 to 4885 ms a picture with SwiftShader on a shared four-core machine without a graphics card. This says nothing about the speed of the game.

## Time on a real graphics card

| Machine | Preset | Goal | Measured |
|---|---|---|---|
| MacBook Air M1 | Medium | 60 FPS | not measured |
| MacBook Pro, M Pro | High | 120 FPS | not measured |

To fill this in: desktop settings, **Speed test**, and copy the result.

## The match server under load

Measured on 1 January 2027 in the shared development container, server and bots on the same machine, so the delay leaves out the internet. Repeat it on the rented server.

| | 100 players, 4 minutes | 8 in one room, 3 minutes |
|---|---|---|
| Matches finished / started | 146 / 146 | 5 / 5 |
| Bytes a second, each player, mean | 820 | 1150 |
| Most bytes one player got in one second | 21,229 | 26,317 |
| Processor seconds a minute | 2.18 | 0.33 |
| Delay of a shot, median / p95 / p99 | 0.8 / 3.1 / 7.8 ms | 0.9 / 3.0 / 5.1 ms |
| Mean tick | 0.03 ms | 0.05 ms |
| Memory, most | 126 MB | 77 MB |
| Server errors | 0 | 0 |

The worst tick since the start of the server was 13.8 ms. `server/load.ts` makes these numbers.
