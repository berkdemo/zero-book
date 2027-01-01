import { makeApp } from "./app";
import { readConfig } from "./config";

const c = readConfig(process.env);
const { server, db, live, tidy } = makeApp({
  ...c,
  // No mail service is connected. A test server shows the code in its console; any other sends it nowhere.
  mail: (email, code) => console.log(c.pretend ? `login code for ${email}: ${code}` : "login code asked for, but no mail service is connected"),
  log: process.env.ZB_LOG === "0" ? undefined : (line) => console.log(line),
});
server.listen(c.port, c.host, () => console.log(`Zero Book API on ${c.port}, ${c.mode}`));
const hourly = setInterval(() => {
  try {
    console.log("tidy", JSON.stringify(tidy()));
  } catch (e) {
    console.error(e);
  }
}, 3600000);
let stopping = false;
for (const s of ["SIGINT", "SIGTERM"] as const) {
  process.on(s, () => {
    if (stopping) process.exit(1);
    stopping = true;
    clearInterval(hourly);
    void live.close(c.stopMs).then(() => server.close(() => (db.close(), process.exit(0))));
  });
}
