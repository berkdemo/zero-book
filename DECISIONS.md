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
- **Paper photos stay on the device** and are not saved; only the group numbers are. The marks sit on a ring near the group because a sheet curls at its corners.
- **The hole finder prefers to miss.** A missed hole takes one tap; a false one would bend the click advice.
- **Pistols have their own 2D range.** Sights, trigger and group matter there, not a landscape, and it runs on anything.
- **A held button is the trigger.** Filled bar: clean break. Early release: a slapped trigger that throws the shot the way the correction chart says.
- **Empty pistol figures stay empty.** The simulation then uses the barrel length plus 45 mm as sight radius and 24 N as pull, and the page still says the figure was not found.
- **A night device replaces the picture, not the scope.** Reticle, clicks and zero stay those of the day scope, so a player's data holds after dark.
- **Thermal shows no ink.** The paper gets a heat pad, as on real night ranges.
- **Hunting follows no country's law** and shows blood. The owner decided both.
- **The hunt waits for the player, not the clock.** A bedded animal pushed too early runs again; waiting thirty minutes is one key.
- **Unreal comes later, so rules stay apart from pictures.** Ballistics, gear, senses, anatomy and wounds import no drawing code. The three.js picture will be rebuilt there, not carried over.
- **Unknown figures stay marked in Unreal.** A table cannot hold "nothing", so the cell is zero and its name stands in the row's Unknown list.
- **Playing together needs no server.** Two codes are passed by chat. The price: each side sees the other's internet address, and the page says so. Some strict networks will refuse the line until there is a relay server.
- **A live guest and a recording share one set of messages**, checked field by field before use.
- **A guest's own save is set aside** and comes back untouched when they leave.
- **WebGPU is not ported.** Our grass, shadows and post effects are GLSL, which three.js' WebGPU renderer does not take; it would mean writing them all again, and the next picture is made in Unreal. The Mac app draws through Metal by way of ANGLE.
- **The first start skips the title page** and lands on the bench. Later starts open the title page.
- **The server stays off until the owner says so.** Without its address the account pages do not exist in the game.
- **Nothing is locked behind Pro.** The page is a draft with pretend sales.
- **The server counts, the player's copy does not.** Scores come from hole positions. Groups tighter than any rifle here wait for a person.
- **Career steps and achievements ask for results, never for time or rounds.**

## Backlog, phases 1 to 3

- **130, no worker for the solver.** One path takes 0.36 ms. The slow part was searching the zero angle again and again; it is now remembered. Files: `src/ballistics/solver.ts`.
- **217, cant.** The lean moved from the hit to the bore, which is what happens on a real rifle. `SOLVER_VERSION` went to 2. Files: `solver.ts`, `rifle.ts`, `ZeroBookBallistics.h`.
- **222, 8 % limit.** Box and chronograph seldom differ more. Beyond that a wrong distance or click value is likelier. Nearer than twice the zero distance the fit is refused, because velocity hardly shows there.
- **309, one zero per kit.** The mount and the S44 baffle count are part of the kit too, since both move the hit.
- **Unreal, suppressor levels.** Calibre names such as ".308 Win" cannot be C++ members, so the plugin would not have compiled. They are now a list of keys and values, and the export stops on such a name.


## Instruments

- **Turrets by number in a panel of the game**, not a browser prompt: Electron has none, so typing clicks did nothing in the Mac app.
- **A found BC belongs to the load.** Choosing another load or rifle drops it.
- **Escape leaves a text field and closes its panel.** Other keys still type.

## Practice

- **Real shooting stays apart** from the game's numbers: its own list, totals and mean.
- **The day's plan starts with the worst measured skill**, then what was never tried. Under three groups a skill counts as not measured.

## Kits

- **A part the player describes sits on the same shelves** as the catalogue (`shelve`), so solver, fit checks and comparison need no second path. It carries `own` and is never called sourced.
- **An unknown part in a code is an error**, not replaced by a default. A kit that silently changed would give wrong drops.

## Checks

- **A save entry of the wrong kind falls back to its default alone.** One spoiled entry must not cost the player the rest.
- **Browser checks run apart from the build**, nightly and when they change, so a push is not held up by software drawing.

## Weather

- **Snow and water are laid on by the shader** over the summer scene, from the direction a surface faces. No second set of models, and any new prop takes part by itself.
- **Snow means frost**: at least three degrees below zero, whatever the hour. A temperature the player set by hand stands.
- **No live weather** from the player's place, see F11.

## Goals

- **The week is judged from the log**, not from a counter, so nothing can be claimed twice and an old group never counts.
- **No points and no levels for time spent.** The division is a plain reading of the last twenty groups.
- **Messages wait their turn** and never come while a group is being shot.

## Against others

- **A challenge is a code, not a server entry.** It holds the five holes; points are counted again on reading, so nobody can type in a score. Whoever edits the holes by hand can still cheat: it is meant for friends.
- **The first attempt counts**, later ones are practice.
- **The month's course hands out one rifle**, so the shooter is compared and not the kit.
- **Colours of the rifle are earned by achievements** and change nothing in the shot.

## Units and mastery

- **Each reading has its own unit** (temperature, wind, pressure, bullet speed) on top of metric or US; rules always work in SI.
- **Mastery counts different things done**, not hours. Certificates name what was met.
- **A link to something gone says so** and offers the way on, instead of falling back to the title.

## Ranges

- **One ground, many places.** Nine ranges share the terrain and differ by a page of data (`src/data/lands.ts`): plants, stones, tints, hills, lanes. A new range costs no code, and Unreal can read the same page.
- **The place changes the shot, not only the picture**: altitude, temperature, wind and mirage come from the map. Desert air at noon opens groups 1.6 times as much, frost a third as much. These factors are approximate.
- **The middle lanes are graded** past 40 m. At a kilometre the tops of the swells came within 5 cm of the line of sight.
- **Ranges are named after regions**, not after real clubs, and claim no real address.
- **The owner's own range stays hidden** until there are photographs of it.
- **The size of the first download was put on record again**: 11% more in code since the last time, from challenges, pistols, sounds and ranges. The Mac app has it on disk.

## Shot feel

- **The plan was not put up for approval.** The file asks for it, the owner then asked for everything without questions.
- **The bullet plays slowed in lessons and up to 300 m, in real time beyond and on every course.** A course is timed, so nothing may hold its trigger.
- **A slow frame may move the bullet up to 0.25 s**, not 0.05 s. Where it lands is settled at the trigger, so big steps cost nothing, and a weak machine does not stretch a second into ten.
- **The stretch of the side view fits the shot** and is written beside it. A fixed 20 times would run off the page at 600 m and show nothing at 25 m.
- **Hunting is unchanged.** "No animals, no blood" in the file is about the zeroing range; the hunt stays as the owner asked before.
- **The solver was not touched.** The port vectors are the check: the same twenty shots give the same numbers.
- **Two pictures on a miss** became one drawing and the spotting scope, which already shows the place for two seconds.

## Online, accounts, sales

- **Node with `ws` and SQLite**, one process. One machine is enough for the first thousands, and it costs little. The tables can move to another database later.
- **Client and server share one shot function.** The game shows the hole at once, the server decides.
- **Tokens in the header, not cookies.** The Mac app and the web page are on other addresses than the server.
- **No password anywhere.** A mailed code, Google or Apple. Nothing to reset, nothing to leak.
- **Names are one of a kind**, look-alike letters included.
- **Saves are sent by themselves** for new accounts, and can be turned off.
- **Results with the correction advice on have their own table.** In the week's league the better of the two counts.
- **Nobody is banned by a rule.** A strange result waits for a person, and the player can answer.
- **Nothing is locked and no live key is accepted.** Prices: 5.99 a month, 49 a year, 89 once, 2.99 for colours, all a guess for the owner.
- **No trial, no countdown, no random reward.** The trial is a number in `tiers.ts`, now zero.
- **Online play stays free.** A match between a free and a paid player must be the same match.

## Light, surfaces and built ranges

- **SMAA over MSAA on High and Ultra, no TAA.** TAA was weighed for Ultra and left out: it mixes earlier pictures in, and thin moving things pay for it. Here those are the reticle, the tracer and grass at 7x. SMAA looks at one picture and is skipped round the glass, which is soft anyway.
- **Far blur only in title and lane pictures.** With the bare eye the targets used to lose 2.6 px of sharpness beyond 80 m. The near end of the rifle stays soft.
- **An hour turns into the next in 1.6 s**, and free practice may run from noon to dusk in 5, 15 or 30 minutes. Both lay two sky photos over each other with their suns in one place. Temperature and mirage move with it. Stages keep the hour they were written for.
- **The same recordings, another mix.** Birds, wind and crickets differ per range and hour through a table (`src/data/ambience.ts`). Crickets are made in code, since no new recording was fetched.
- **Two targets closer than 2 m cannot be saved**, except at the very same distance, where they share one frame. Ranges that came by link before this rule still open.
- **Markings on the rifle say what any such rifle says**: SAFE, SEMI, 5.56 NATO and the power numbers. No maker's name, logo or serial.
- **The scale picture is schematic.** Barrel and overall length are the maker's figures; where no length is published the page says so. Detailed models of sixty rifles do not exist with a clear licence.
- **Ground textures stay JPEG.** Fifteen files, 21 MB on disk and about 117 MB on the card. The app is about 310 MB against a limit of 3 GB and the title stands in under five seconds, so KTX2 would answer no measured problem. Models already use Meshopt and KTX2.
- **The updater needs two keys**: `ZB_UPDATES=1` and a certificate. One alone leaves the app without an address.
- **Space is the trigger on a trackpad.** Chromium does not report force-click, so a key is the option that works.

## Questions, training, loading

- **Known chapters of the question lessons can be skipped.** Kits too slow for a question fall back to the STS load, so an answer always exists.
- **Cold shots on the training sheet are measured from the cross**, not from the group's centre: the first round is the one that counts.
- **The build without brands hides the names on screen.** They stay inside the file, which the page says.
- **Seldom opened pages load after the start.** The record for the first download was not raised.
- **The trigger is timed by the clock, not by pictures.** A slow computer used to make a full press look rushed.

## Accessibility and release

- **Helped results stay, with a word beside them.** One-press trigger or no clock is written at the result, a result without help stands above it, and shared tables do not get it.
- **Three flashes a second is one limit for the whole line**, not one for each shooter.
- **The texture decoder was changed in two places.** It wrote functions as text, which a strict content policy forbids. Opening the policy would have weakened the whole page.
- **A new web release waits for a yes.** Before, it took over at once and could mix two releases.
- **Testers hand over a file.** Without a server there is nothing to send to, and nothing leaves by itself.
- **The investor text has no market figure.** None was found that counts this kind of game.

## Third worker

- **Scopes track true.** Earlier catalogue rows carried tracking errors that no maker had published. They are gone; the worn scope in the exercises is an invented example and says so.
- **Keys:** H hides the panels and U lists the keys, as the backlog asks. They were the other way round. A player's own bindings stay.
- **A rifle class counts fifteen only with sources.** All eight reached it, so none is reported short.
- **Federal and CCI coefficients are used as G1**, because the makers do not name the table.
- **32 sounds at once on every preset**, not 24 and 48: the line never came near either number.
- **The replay film shows the 3D view only.** The drawings beside it are separate canvases, and a film of the page would need the browser to ask for the screen.
- **Left out:** the distance tape on the scope, bore sight and collimator, sway levels, stick centring, mouse smoothing, bench height and the printed target. They were begun and taken out again unfinished; no setting for them exists.

## Menus and first visit

- **One door per place.** Rifle, pistol and ranges stand under Range; kit and safe under Gear; progress and real paper under Logbook.
- **Settings open over the range.** Leaving for a page used to end the group.
- **Unfinished languages are hidden.** A page half in English helps nobody. An old save keeps its choice.
- **The owner's build stays as it is**: Turkish, metric, the Saint on the bench. Other starts are build switches, not settings.
- **The best group is compared like with like**: same kit, same distance.
- **On a tablet the glass is smaller.** At full size the turret buttons and the trigger were cut off.

## Mac app, leftovers

- **The ground stays JPEG unless `ZB_PACK=1`.** The packed files are ready, but nobody has compared them on a real graphics card.
- **An Edit menu on the Mac.** macOS hands Cmd+C and Cmd+V to an app through its menu; without one a code could not be pasted.
- **Sleep opens the break page and writes the save.** Nothing is held down and no clock runs on when the lid opens again.

## The hit is seen, and its picture opens large

- The bullet's way, the bullet itself and a ring where it ended are drawn over the glass, above the lines of the cross, because the 3D trail alone was too faint to follow. The ring stays until the next shot. In the lost-turn mission a miss gets no ring: there the player has to find the dust.
- `I` opens the picture of the hit across the screen while the game holds the mouse. A miss outside the sheet is shown at its true place, so the picture goes as wide as it must.
- Esc right after a shot frees the mouse and keeps the card. The next Esc pauses.
- On the club range a low bullet now stops at the ground too, not only in the valley.
- When the glass looks past the target, an arrow shows which way it is.
- A held mouse sometimes reports one false leap of hundreds of pixels. `src/game/jump.ts` drops a move of more than 200 px that did not grow out of the moves before it. A real flick loses at most its first report.
- The bubble level touches its end at a lean of 5 degrees. Makers give no figure. The bubble climbs to the high side; the sentence in the coach had it the wrong way round.
- A miss that passes the target is marked beside the target and not where it meets the ground far behind: the words tell the distance from the centre at the target. A bullet that hits the ground in front of the target is marked on the ground.
- Row 473 (wind by height) stays open: it would change the ballistics, which the owner has frozen.

- **New sheet after a group:** the change takes about a second outside and two and a half in the tunnel. It never holds the player up: a shot, another distance or the calm setting puts the clean sheet in place at once.
- **Mark of a miss:** on by default, because a miss without any trace was the owner's own complaint; the switch is in the settings.

- **Ranges from a file:** looks, weather and distances only, never code. A file with an unknown plant, a wrong colour or a number far outside our own ranges is turned away with the field named. Such a range stays on the computer and is left out of matches, because the other player does not have it.
- **First download:** the unpacker for packed pictures now comes only when a picture needs it, 588 to 550 KB.

- **Mounting the scope (311):** optional, on the gear page. It never changes the ballistics. A scope that was taken off keeps its zero, shown as not confirmed until three shots are fired and the zero is saved. Eye relief is taken as about 90 mm for every scope and labelled approximate, because the catalogue holds no maker's figure.
- **Bars for breath and trigger (354):** the guided mode shows them, otherwise they stay away unless the setting says "always". The wall sits at the share of the press from which a shot breaks clean.
- **Unfinished group (33):** kept with the range, and put back only with the same gear, distance, sheet and group size still unfilled. Not in the valley, where the target is chosen anew, nor in matches.
- **Fluff and dust (482):** on High and Ultra only, near the shooter, hidden in the glass so nothing covers a target.
- **Lens faults (287, 288):** only the colours part, and only near the rim. Bending the picture would make the marks of the reticle measure wrong away from the middle, so it is left out.
- **Target camera (316):** off by default, not in matches or stages, and only for paper. It shows the sheet as it was up to two seconds ago and says so.
- **Low without a chain (149):** the row asks for tone mapping and FXAA. The graphics card already smooths the edges of the plain picture, and a second pass would cost a weak machine more than it gives.
- **Cap of the turret (294, 295):** the paint line and the loose cap change only what the cap shows. Clicks and impact stay, and nothing pretends that the Whiskey3 has a zero stop. The direction of the UP arrow follows the usual American one; the maker's page does not show it.
- **Eye box (280, 281):** SIG gives no figure for how far the eye may move, so the sizes are ours and the code says so.

## The stage field (rows 719, 751)

- A range can now be `unposted`: its targets have numbers, and the bar, the stage list, the card and the computer do not tell a distance until the player ranges it (F). The card keeps to round distances there and the computer starts at 100 m. After a shot the result names the real distance, because then it teaches.
- The barricade before the player has its top at 0.82 m, the height of the bench, so the rifle and the line of sight stay where the ballistics put them. On ranges without a bench of the owner's kind the bench still stands in for it.
- The props are our own shapes with the photographed wood and rock already in the game. No maker's product is copied.

## Order of loading, small plants, switched off buttons (rows 12, 58, 116, 172, 602)

- The rifle goes over the line before the plants and the cars. Nothing waits longer than four seconds for it.
- A tree narrower than two pixels is left out on every setting. Nearer cuts stay as they were, so the woods on the hills do not thin out.
- A control that is switched off used to be half transparent and fell to 1.4 to 1. It now has a broken edge, no colour and readable words.
- The drawer of a lesson stays open while the player turns the turret. It used to close with the first click.
- The reticle check allows one cell of 21 tones instead of 18: GitHub's machine draws the letters up to 19 apart from where the pictures were stored. The checks that another reticle and marks a tenth too large are noticed still hold.

## Trial version, mist, release package (rows 4, 57, 712, 1507, 1511, 1512, 1530, 1545, 1546)

- The trial holds the safety page, eight lessons, the club range and the plain, and two stages. Pistol and Together belong to the full game and say so when an old link opens them. Today's course stays, because it is one stage a day.
- The mist on the Carpathian meadow changes the picture only. Paper and board stay clear, as on the river, so nobody loses the target.
- The sentence about trademark licences left the gear page. It spoke to the owner, not to the player; the point stands in `docs/compliance.md`.
- The release package is made on the desk and stays there. It holds no Mac app: that one is built and opened by GitHub's Mac.

## Mounts, magazine, second sources (rows 200, 201, 248, 249, 372, 852, 889, 890, 1087)

- A named mount gives its height over the rail. 1.2 in from rail to bore is added for the sight height and marked unverified, because no maker's page with that figure was found.
- In practice an empty magazine is changed at once. A stage or a match still counts 1.8 s, or the clock would mean nothing.
- The trial is tested as the built site. Vite allows one dev server per project, and the built site is what a player gets.
- The game says "artı" everywhere, not "retikül"; "gözlem dürbünü", not "spotter".

## Twenty cards: light, weight, readings (2 January 2027)

- The cards ask for a camera shake and a stop at the hit. That replaces the older rule "no screen shake". Both have a switch, both are off with less movement, and neither touches time of flight or point of impact.
- Evening is the first hour, because the card asks for a sun 5° to 15° high. A save from before this change that stood on midday moves to evening once.
- The photo held against the game is "qwantani sunset" from Poly Haven. Round 1: no warm sun on the grass, grey sky, dark foreground. Round 2: wood and earth too red, blue lens, pale sky. Round 3: closer in light; the grass of the game is still greener than the dry grass of the photo.
- AgX was chosen over ACES: the sky keeps its blue and shadows keep their detail.
- No puddles on dry days. The first try had a few, and they read as snow.
- Two readings stay on the screen: wind and rounds. The turret, zoom, distance and compass come when they change.
- The owner's rifle has one free recording. Pitch moves by 5 % and level by 2 dB; no second recording was made up.
- No jump was added. Forgiveness went to the trigger and the breath.
- Times of the dearest parts come from leaving each part out. Parts share work, so they do not add up. Numbers from this machine are software drawing and say nothing about a Mac.
