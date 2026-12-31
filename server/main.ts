import { makeApp } from "./app";

const env = process.env;
const { server, db } = makeApp({
  db: env.ZB_DB ?? "zero-book.db",
  origins: (env.ZB_ORIGINS ?? "http://127.0.0.1:4173,zerobook://app").split(","),
  // No mail service is connected. In test mode the code goes to this console; otherwise it goes nowhere.
  mail: (email, code) => console.log(env.ZB_MODE === "test" ? `login code for ${email}: ${code}` : "login code asked for, but no mail service is connected"),
  adminToken: env.ZB_ADMIN ?? "",
  pay: env.ZB_MODE === "test" ? "test" : "off",
});
const port = Number(env.PORT ?? 8787);
server.listen(port, env.HOST ?? "127.0.0.1", () => console.log(`Zero Book API on ${port}`));
for (const s of ["SIGINT", "SIGTERM"] as const) process.on(s, () => server.close(() => (db.close(), process.exit(0))));
