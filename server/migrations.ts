/** Database changes in order. Never edit one that has shipped; add the next. */
export const MIGRATIONS: string[] = [
  `CREATE TABLE players (id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, plan TEXT NOT NULL DEFAULT 'free', created INTEGER NOT NULL);
   CREATE TABLE tokens (hash TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, created INTEGER NOT NULL);
   CREATE TABLE codes (email TEXT PRIMARY KEY, hash TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0);
   CREATE TABLE saves (player TEXT PRIMARY KEY REFERENCES players(id) ON DELETE CASCADE, rev INTEGER NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL);`,
  `CREATE TABLE clubs (id TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE);
   CREATE TABLE members (club TEXT NOT NULL REFERENCES clubs(id) ON DELETE CASCADE, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, PRIMARY KEY (club, player));
   CREATE TABLE scores (board TEXT NOT NULL, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, score INTEGER NOT NULL, spread REAL NOT NULL, shots TEXT NOT NULL, review INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (board, player));
   CREATE INDEX scores_order ON scores (board, review, score DESC, spread);`,
  `CREATE TABLE events (player TEXT REFERENCES players(id) ON DELETE CASCADE, name TEXT NOT NULL, detail TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE INDEX events_name ON events (name, at);
   CREATE TABLE errors (message TEXT NOT NULL, stack TEXT NOT NULL, gpu TEXT NOT NULL, version TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE frames (gpu TEXT NOT NULL, quality TEXT NOT NULL, fps REAL NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE feedback (player TEXT REFERENCES players(id) ON DELETE SET NULL, words TEXT NOT NULL, at INTEGER NOT NULL);
   CREATE TABLE waitlist (email TEXT PRIMARY KEY, at INTEGER NOT NULL);`,
  `CREATE TABLE receipts (id TEXT PRIMARY KEY, player TEXT NOT NULL REFERENCES players(id) ON DELETE CASCADE, item TEXT NOT NULL, cents INTEGER NOT NULL, currency TEXT NOT NULL, mode TEXT NOT NULL, refunded INTEGER, at INTEGER NOT NULL);`,
];
