# Decisions

- **WebGPU after the valley map.** Every custom shader (grass wind, ground, hills, shadow slices, worn metal, scope disc, effects, post) has to be rewritten in TSL for three's WebGPU renderer. The game already runs on Metal through ANGLE at a steady 60 on the CI Mac. The valley brings new shaders, so porting afterwards means doing it once.
- **Mac list replaces the Windows/Tauri list.** Same code later builds for Windows.
- **Additions come right after the Mac app**, before the 60 and 50 item lists, as the owner asked for a place between the Mac app and the backlog.
- **Shadow slices are our own**, not three's CSM: the bench view and the glass keep separate maps, so neither is redrawn for the other.
- **The valley turns under the shooter.** Every target is straight ahead in its own frame, so solver, turret and hit card work as on a lane. Swinging the rifle past the middle to the next target changes the frame without moving the picture.
- **Targets are baked.** `scripts/bake-valley.mjs` finds places with a clear line of sight and writes `valleyTargets.json`; the tests check the lines again.
- **Markers follow the coach setting** until the player picks a style, because there is no separate senior mode yet.
- **Unverified figures stay in, marked.** Each catalogue row lists the fields no maker page confirms; the gear page prints them. `gear-sources.json` holds one entry per part.
- **Models that changed names.** Sako 85 is out of production, so the 90 stands in; Orion Pro Max is a 3-18; Vector sells "Tauron", not "Taurus"; the Razor 1-10 is Gen III. The Hornady ELD Match in .223 is 73 gr, so the 77 gr load is Federal's Sierra MatchKing.
- **Handling is relative to the owner's kit**, which stays at exactly 1 for sway and kick. Recoil is pressed together (power 0.6) because a .50 at true scale would leave the screen.
- **Published reticle drawings switch on with the scope.** A scope without one gets the numbered cross, in mils on MRAD glass.
- **One engine for stages.** Matches, the story mission and player-made ranges are the same kind of data (`data/stages.ts`) run by one state machine (`game/stageRun.ts`). The wind on a stage depends only on its seed and clock, so every attempt gets the same wind.
- **A stage lends a rifle** when it needs another calibre (.22, or 6.5 for 1000 yards). Nothing from a stage is written into the player's own zero or profile.
- **Against the clock the hit card stays closed**; the stage panel calls hit, miss or ring. The card is one button away.
- **Barrel figures are approximate and say so.** The scale follows open tests (RECOIL's AR-15 barrel test: about half an inch to an inch after 35 quick rounds). Velocity spread is 8 m/s for plain FMJ and 4 for match loads.
- **Certificates are pictures inside a PDF**, because the built-in PDF fonts lack ğ, ş, ı and Cyrillic. The name is never stored.
- **Club reports are files.** Until there is a server the student saves one and the instructor opens it.
