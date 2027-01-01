/** `VITE_DEMO=1 npm run build` makes the trial version for Steam: the first lessons, free shooting on two ranges, two stages. Saves open in the full game. */
export const DEMO = Boolean(import.meta.env.VITE_DEMO);

const LESSONS_IN = 9;
const STAGES_IN = ["prs-barricade", "benchrest-100"];
const RANGES_IN = ["club", "anatolia"];
/** Rooms of the full game. */
export const CLOSED_IN_DEMO = ["pistol", "together", "online"];

export const demoLessons = <T>(all: T[], demo = DEMO): T[] => (demo ? all.slice(0, LESSONS_IN) : all);
export const demoStages = <T extends { id: string }>(all: T[], demo = DEMO): T[] => (demo ? all.filter((s) => STAGES_IN.includes(s.id)) : all);
export const demoRanges = <T extends { id: string }>(all: T[], demo = DEMO): T[] => (demo ? all.filter((m) => RANGES_IN.includes(m.id)) : all);
