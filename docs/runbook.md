# When something is down

There is nothing online today. This is for the day there is.

First: say what you see, when it began and which build runs. Then the shortest way back. The cause comes after.

| What | First | Then |
|---|---|---|
| The server does not answer | `curl -fsS https://<server>/v1/health`. Start the process again. The game for one player runs on without it | Show `landing/maintenance.html` from the web host. Look at the last log lines for the request id |
| It answers slowly | `/admin`, numbers of the last hour. If matches cause it, stop the process: matches end, everything else waits | `npm run load` against staging with the same numbers |
| A bad web build went out | Put the files of the last tag back (`docs/RELEASE.md`). Players get the change at their next reload, never half of it | A line in `docs/known-issues.md`, a test that fails without the fix |
| A bad server build | Start the build before. Tables only gain columns, so it can read the newer file | The same |
| The database is broken | Stop the server. Keep the broken file. `npm run server:tool -- check copy.db` on the newest backup, then start on it | Tell the players what is missing: everything since that copy. Their computers still hold their saves and send them again |
| Somebody misbehaves in matches | `/admin`, reports. Mute, close the account, note the reason | Look at the appeal yourself |
| A flood of requests | The limits per address answer with 429. Switch on the host's own protection | |
| A key got out | Make a new one, throw the old away, restart. Sign everybody out if it was the server's own key | `SECURITY.md` |
| Errors go up after an update | `/admin`, errors by build and graphics card | Back to the build before if more than 1 in 100 visits goes down |

## Watching

`node scripts/uptime.mjs <address> ...` asks each address once and ends with an error if one is down or slow. Run it from cron on a second machine every five minutes. Who gets the message is for the owner to set up; nothing is sent from here.

Worth a message: two failed checks in a row; more than 20 server errors in ten minutes; crash-free visits under 99%; a deployment that failed.

## Every month

Bring a backup back on another machine. Open the build before. Read `/admin` for people who can see data.
