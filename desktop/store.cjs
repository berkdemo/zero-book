// Small JSON files that survive a crash in the middle of a write: a new file is written beside the old one and
// then takes its place. The previous version stays as .bak and is read when the main file is damaged.
const fs = require("node:fs");
const path = require("node:path");

function read(file) {
  for (const candidate of [file, `${file}.bak`]) {
    try {
      const text = fs.readFileSync(candidate, "utf8");
      JSON.parse(text);
      return text;
    } catch {
      // Missing or damaged. Try the older copy.
    }
  }
  return null;
}

function write(file, text) {
  JSON.parse(text);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.new`, text);
  if (fs.existsSync(file)) fs.copyFileSync(file, `${file}.bak`);
  fs.renameSync(`${file}.new`, file);
}

/** The game saves many times a second while a slider moves. Only the last one of each burst reaches the disk. */
function lazyWriter(file, delayMs = 250) {
  let waiting = null;
  let timer = null;
  const flush = () => {
    clearTimeout(timer);
    timer = null;
    if (waiting === null) return;
    const text = waiting;
    waiting = null;
    write(file, text);
  };
  return {
    save(text) {
      waiting = text;
      timer ??= setTimeout(flush, delayMs);
    },
    flush,
  };
}

module.exports = { read, write, lazyWriter };
