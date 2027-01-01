# Law and privacy, the list

**P** = a professional has to look at it. **O** = the owner decides or does it. Done = in the code, with a check.

| | Point | State |
|---|---|---|
| P | `docs/legal/PRIVACY.md` | draft |
| P | `docs/legal/TERMS.md` | draft |
| P O | `docs/legal/REFUNDS.md` | draft |
| P | Brand names, see below | open |
| P O | Age rating, see below | answers prepared, nothing sent |
| P O | Seller, address, tax numbers, imprint | open |
| P | Consumer law for subscriptions in the EU, the UK, Türkiye and Ukraine | open |
| P | Laws on showing firearms in games and adverts, by country | open |
| | Cookies | none are used. Storage is only what the game needs, so no box is shown |
| | Counts and letters | two separate choices, off by default, can be taken back |
| | Young players | a switch "I am under 18" turns written chat and buying off and keeps the profile closed. No birth date and no papers are asked for |
| | Download and deletion | buttons on the account page; a test walks every table |
| | How long things are kept | `docs/backend.md`; the server throws old rows away itself |
| | Content policy, source maps, private files | `scripts/check-dist.mjs` in every web build |
| | Notices of shipped code and typefaces | `THIRD-PARTY.txt` in every build, linked on the Help page |
| | Files of the range | every one on `scripts/range-assets.json` with source and hash; the build check fails on a stranger |
| | Megascans and other Unreal-only material | not in the repository; the build check looks for it |
| O | Backups: where, who may read, encrypted | see below |

## Brands to look at before selling

The game names makers and shows their published figures. It uses no logos; the shapes are our own general drawings. `VITE_PLAIN_NAMES=1 npm run build` makes a build without any brand name, with the same figures.

66 names from the catalogue, 1 January 2027: AFTactical, Accu-Tac, Accuracy International, Aero Precision, ArmaLite, Armageddon Gear, Ase Utra, Athlon, Atlas, BCM, Barrett, Bergara, Blaser, Browning, CZ, Christensen Arms, Colt, Crimson Trace, Daniel Defense, Dead Air, Desert Tech, HUXWRX, Harris, Hausken, Heckler & Koch, Holosun, IWI, KRG, Kestrel, Knight's Armament, LMT, Leofoto, Leupold, MDT, Magpul, MasterPiece Arms, Mauser, McMillan, Nightforce, Noreen, Precision Armament, Primary Arms, Remington, Ruger, SIG Sauer, Sako, Savage, Serbu, SilencerCo, Smith & Wesson, Spartan Precision, Springfield Armory, Steiner, Steyr, SureFire, Thunder Beast, Tikka, Trijicon, Two Vets, Vector Optics, Vortex, Wiebad, Wilcox, Winchester, Zbroyar, Zeiss. To these come the makers of ammunition and pistols (`src/data/gear.json`, `src/data/pistols.ts`) and the names of competitions (PRS, F-Class, IPSC, USPSA) and targets.

Questions for the lawyer: may the names stand in a paid game as a description of real equipment; do some shapes (the SAINT handguard, scope housings) count as protected designs; which makers ask for a licence and which for a line of thanks; may names appear in adverts and store pictures. Safest order: sell the plain build first, add names one written yes at a time.

The sentence that no maker has endorsed the game stands on the Help page and in the store texts.

## Material

`CREDITS.md` names every picture, model and sound with its licence: CC0, and MIT for the Rocketbox people. Typefaces: SIL Open Font License. Code: MIT, and Apache 2.0 for the texture decoder, which is changed and says so in its first lines. There is no music. The Draco decoder was in the repository without being used and is out.

Not checked by a person: whether those who put CC0 sounds on freesound.org really owned them.

## Answers for the age-rating form

Prepared for the IARC form that Google, Microsoft and others use, and for Steam's own questions. **Not sent.** The form decides the age, not we.

| Question | Answer |
|---|---|
| Shooting at people | No. Paper, steel and clay targets |
| Shooting at animals | Yes: hunting of roe deer, red deer and wild boar in the valley, realistic |
| Blood | Yes, where a bullet strikes an animal and on its track. No dismemberment |
| Real weapons | Yes, rifles and pistols in realistic form |
| Teaching the use of weapons | Yes: zeroing, wind, distance. No making or changing of weapons |
| Words, sex, drugs, gambling, fear | No |
| People can write to each other | Yes in online matches, off for accounts under 18; can be muted and reported |
| Buying inside | Prepared, switched off |
| Place is shared | No |

Background: PEGI raises the age as violence looks more like real life, for people and animals alike ([What do the labels mean?](https://www.pegi.info/what-do-the-labels-mean)). Expect 16 or higher with the hunt. A build without it would get a lower one; the owner keeps the hunt.

## Countries

Store pages and partner links are not online. When they are: start with a list of allowed countries, not a list of closed ones; each country gets a yes from the owner after the lawyer's answer. In the game a partner link is only an address in `src/data/gear-sources.json`, and none of them pays anything.

## A question about data

1. Somebody writes. Write down the day; the answer is due within a month.
2. Can they still sign in? Point them to the account page: download and delete are there. Done.
3. If not: ask for a login code to the address on the account. No identity papers.
4. No address on the account: we cannot know whose it is. Say so, and that a guest account goes by itself after 400 days.
5. Otherwise use `/admin`. Opening a person asks for a reason, and the reason is kept.
6. Deleting also means the backups: they go when they are thrown away. Say when that is.
7. Write down what was done, without copying the data into the note.

## Backups

`npm run server:tool -- backup` makes the copy. Until the owner has hosting, this is the proposal: every night, encrypted before it leaves the machine (`age` with a key that is not on the server), kept 30 days, read only by the owner, tried back once a month with `check`. Nothing of this runs today.
