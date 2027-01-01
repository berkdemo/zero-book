# How much work a picture is

`node e2e/benchmark.cjs [preset] [map,map…]` opens each range at 1280 × 800, goes through the same five views and prints one line per range (`OUT=file` keeps them).

## Counts

Draw calls and thousands of triangles. They do not depend on the graphics card, so they compare ranges and builds.

| Preset | Range | own eye | glass | along the line | down the lane | from behind |
|---|---|---|---|---|---|---|
| high | club | 392 / 1833k | 395 / 3031k | 496 / 1635k | 392 / 1807k | 513 / 1758k |
| high | texas | 388 / 1609k | 395 / 2980k | 463 / 1520k | 374 / 1558k | 497 / 1596k |
| high | wyoming | 364 / 1408k | 370 / 2751k | 457 / 1351k | 364 / 1369k | 483 / 1375k |
| medium | club | 313 / 1360k | 392 / 2331k | 494 / 1485k | 375 / 1495k | 518 / 1619k |

Measured on 1 January 2027, before the last change to how SMAA is loaded. Not measured yet: the other ranges. The shared machine was too busy and the run stopped at its time limit, which has since been raised.

## Time, drawn by the processor

3248 to 4885 ms a picture with SwiftShader on a shared four-core machine without a graphics card. This says nothing about the speed of the game.

## Time on a real graphics card

| Machine | Preset | Goal | Measured |
|---|---|---|---|
| MacBook Air M1 | Medium | 60 FPS | not measured |
| MacBook Pro, M Pro | High | 120 FPS | not measured |

To fill this in: desktop settings, **Speed test**, and copy the result.
