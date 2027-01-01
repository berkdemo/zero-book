# Privacy, draft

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

To fill in: who runs the service, contact address, where the server stands, how long backups live, lawful basis for each item, age limit, the mail and payment companies once chosen.
