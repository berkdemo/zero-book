# Decisions

- **WebGPU after the valley map.** Every custom shader (grass wind, ground, hills, shadow slices, worn metal, scope disc, effects, post) has to be rewritten in TSL for three's WebGPU renderer. The game already runs on Metal through ANGLE at a steady 60 on the CI Mac. The valley brings new shaders, so porting afterwards means doing it once.
- **Mac list replaces the Windows/Tauri list.** Same code later builds for Windows.
- **Additions come right after the Mac app**, before the 60 and 50 item lists, as the owner asked for a place between the Mac app and the backlog.
- **Shadow slices are our own**, not three's CSM: the bench view and the glass keep separate maps, so neither is redrawn for the other.
