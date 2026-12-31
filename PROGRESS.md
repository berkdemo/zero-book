# Progress

done = built and checked · part = something is missing, named in the note · open = not started · needs owner = needs an account, a purchase or a real person

Order of work: Mac app (M) → additions (V, G, F, P) → 60 fixes → 50 MVP tasks → backlog 1–1546.

## Mac app

| Task | State | Note |
|---|---|---|
| M1 | part | arm64 done. The universal app is built and checked for both processors in CI. |
| M2 | part, needs owner | .dmg done. Signing and notarizing need an Apple Developer account. |
| M3 | open | Metal through ANGLE (WebGL2) today; the graphics card and backend are logged. WebGPU port: see DECISIONS.md. |
| M4 | done | 30/60/120/unlimited and V-Sync. 120 Hz not seen on a real screen yet. |
| M5 | done | 3D at 0.75 of Retina, UI and reticle at full. |
| M6 | done | The CI check fails on any remote request. |
| M7 | done | Shaders are built behind the loading screen. Range ready after 18.2 s on the first start, 5.1 s on the second (CI Mac). |
| M8 | done | Presets and first-start test. Targets not measured on a real MacBook. |
| M9 | done | Battery life not measured. |
| M10 | done | |
| M11 | part | Chromium does not report force-click. Space is the trigger key on a trackpad. |
| M12 | done | One Esc frees the mouse and pauses. |
| M13 | done | Not tried with a real gamepad. |
| M14 | done | Cloud save comes with accounts (MVP 26). |
| M15 | part, needs owner | In the app, but off until releases are signed. macOS only updates signed apps. |
| M16 | done | |
| M17 | done | |
| M18 | part | Title after 3.3 s, then 1.4 s; app about 310 MB. Models are Meshopt + KTX2, ground textures are still JPEG (21 MB). |
| M19 | done | HRTF. Suppressed 25 dB below bare, from generic published ranges; the S44 has no published figure. |
| M20 | done | |
| M21 | done | `ZB_STORE=steam` or `mas`. Uploading needs store accounts. |
| M22 | done | |
| M23 | done | `docs/port`: vectors, data and plan. |

Drawing cost of one picture, 900×600, scoped (`node e2e/perf.cjs <preset>`):

| Preset | Before | Now |
|---|---|---|
| High | about 3,100 calls, 6.0 M triangles | 312 calls, 2.5 M |
| Medium | not measured | 287 calls, 1.8 M |
| Low | not measured | 171 calls, 1.0 M |

CI Mac (Apple Silicon, virtual, 60 Hz): 79.9 ms a picture before, 11.0 ms now; 60 pictures a second on High.

## Additions

Open: V1–V14, G1–G5, F1–F12, P1–P8.
