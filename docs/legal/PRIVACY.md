# Privacy, draft

Version: draft-1

**Not reviewed by a lawyer. Do not publish before that.** It describes what the code does today.

- Without an account nothing leaves the computer. The save, target photos and notes stay on it.
- An account holds the name, badge and country you choose, your save and five older ones, scores with the position of each hole, friends, clubs, classes, matches, receipts, and an email if you add one. Sign-in with Google or Apple adds their number for you and the address they give.
- The save is sent by itself while "send by itself" is on, which it is for a new account.
- A teacher whose class you join sees the number of lessons and groups, your best group and the day of your last shot, until you leave.
- Target photographs are never sent.
- Play counts and error reports are off until you turn them on. They hold the name of the event, the lesson or stage, the graphics card and the app version.
- Playing together connects two computers directly: each side sees the other's internet address. A public STUN server from Cloudflare is asked for your own address.
- "Download everything" gives you all the server holds. "Delete the account" removes it at once.
- Login codes work ten minutes, a sign-in ends after ninety days without use. How long the rest is kept: `docs/backend.md`. Tokens and codes are stored as hashes.

## On the computer only

- The game keeps its save, settings and, in a browser, its own files (for playing offline) on the computer. All of it is needed for the game to work, so there is no cookie box. There are no cookies, no advertising and no third-party scripts; the build's content policy refuses them.
- The tester's counts (how often the game was opened, on how many days, whether it went down) are off until switched on. They go into a file the player saves and passes on by hand. Switching them off deletes them.
- The text for support holds the machine and the version. Mail addresses, folder names and long codes are taken out of error lines (`src/game/diagnostics.ts`, tested).

## Each item, why and how long

| What | Why | How long |
|---|---|---|
| name, badge, save, scores | the account the player asked for | until deleted |
| email | signing in, restoring | until removed or the account is deleted |
| play counts, errors | finding faults, only after a yes | 400 and 90 days |
| mailing list: address, time, version of this text | one letter when the game comes out, only after a yes | until that letter or a no |
| backups | getting the service back | to decide; proposal: 30 days, then thrown away |

## Who else sees it

Today nobody: there is no server online. Later the hosting company, the mail company and the payment company, each with a contract. Their names go here before the first account is opened.

## Your rights

See, correct, download, delete, say no to counts and letters. All but the last are buttons on the account page. By letter: see "A question about data" in `docs/compliance.md`.

To fill in: who runs the service, contact address, where the server stands, how long backups live, lawful basis for each item, age limit, the mail and payment companies once chosen.
