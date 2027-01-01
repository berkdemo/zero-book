/** The text a player can copy for support. It holds the machine and the build, and nothing about the person. Pure. */

/** Takes out what could name someone: mail addresses, home folders, the query of an address, long codes. */
export function scrub(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[mail]")
    .replace(/((?:\/Users|\/home|[A-Z]:\\Users)[\\/])[^\\/\s:)]+/g, "$1[name]")
    .replace(/(https?:\/\/[^\s?#)]+)[?#][^\s)]*/g, "$1")
    .replace(/\b[A-Za-z0-9_-]{28,}\b/g, "[code]")
    .slice(0, 400);
}

export interface Machine {
  build: string;
  page: string;
  language: string;
  browser: string;
  screen: string;
  gpu: string;
  preset: string;
  online: boolean;
  worker: string;
  saveKb: number;
  rounds: number;
  lessons: number;
  access: string[];
  errors: string[];
}

export function diagnosis(m: Machine): string {
  return [
    `Zero Book ${m.build}`,
    `page: ${m.page.split("/")[0] || "home"}`,
    `language: ${m.language}`,
    `browser: ${m.browser}`,
    `screen: ${m.screen}`,
    `graphics: ${m.gpu || "?"}, ${m.preset}`,
    `line: ${m.online ? "yes" : "no"}, worker: ${m.worker}`,
    `save: ${m.saveKb} KB, ${m.rounds} rounds, ${m.lessons} lessons`,
    `help on: ${m.access.join(", ") || "none"}`,
    `errors: ${m.errors.length ? "" : "none"}`,
    ...m.errors.map((e) => `  ${scrub(e)}`),
  ].join("\n");
}
