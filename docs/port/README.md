# Moving the game to another engine

The Mac app ships from the web code. An Unreal Engine 5 version is a later step, and these files keep it open.

| File | What a port does with it |
|---|---|
| `shot-vectors.json` | Rewrites `src/ballistics/solver.ts`, `drag.ts`, `atmosphere.ts` and `spin.ts` in C++ and compares every impact. A difference above `toleranceM` is a bug. |
| `lessons.json` | Lesson order, distances and texts. |
| `maps.json` | Ranges with distances, wind, altitude, temperature and heading. |
- `lands.json`: ground, plants, stones, hills and tints of each range built from the shared terrain. Colours are linear.

`npm test` fails when the code and these files disagree. After a deliberate change, write them again with
`ZB_WRITE=1 npx vitest run vectors`.

Order of work for the port: solver against the vectors, then aim and recoil (`src/game/aim.ts`, `shooter.ts`), then
targets and scoring, then lessons, then the scene. The first four have no drawing code in them.
