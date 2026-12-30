import raw from "./cases.json";
import { lessonById } from "./lessons";

export interface RealCase {
  id: string;
  week: string;
  lessonId: string;
  title: { tr: string; en: string };
  problem: { tr: string; en: string };
}

export const REAL_CASES: RealCase[] = raw;

export function caseLessonMissing(): string[] {
  return REAL_CASES.filter((item) => !lessonById(item.lessonId)).map((item) => item.id);
}
