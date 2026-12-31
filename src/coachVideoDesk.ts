/** The instructor's video slot: chosen under the lesson list, watched beside the lesson. */
import { dropVideo, keepVideo, videoFor, videoIds } from "./data/coachVideos";
import { LESSONS } from "./data/lessons";
import { btn, el, labeled, text } from "./dom";

type Lang = "tr" | "en";

export function videoCard(lang: Lang): HTMLElement {
  const say = (tr: string, en: string) => (lang === "tr" ? tr : en);
  const box = el("section", "card");
  const select = document.createElement("select");
  for (const l of LESSONS) select.append(new Option(`${l.number}. ${l.title[lang]}`, l.id));
  const coach = Object.assign(document.createElement("input"), { maxLength: 60 });
  const file = Object.assign(document.createElement("input"), { type: "file", accept: "video/*" });
  const status = text("p", "note", "");
  status.setAttribute("role", "status");
  const list = el("div", "");
  const paint = async () => {
    const ids = await videoIds().catch(() => [] as string[]);
    list.replaceChildren(...LESSONS.filter((l) => ids.includes(l.id)).map((l) => {
      const row = el("div", "setting-row");
      row.append(text("span", "", l.title[lang]), btn(say("Kaldır", "Remove"), () => void dropVideo(l.id).then(paint), "quiet"));
      return row;
    }));
  };
  void paint();
  box.append(
    text("h2", "", say("Eğitmen videoları", "Instructor videos")),
    text("p", "muted", say("Her dersin bir video yeri var. Kendi çektiğin anlatımı seç, dersin yanında açılsın. Video bu bilgisayarda kalır.", "Every lesson has a place for one video. Pick your own recording and it opens beside the lesson. It stays on this computer.")),
    labeled(say("Ders", "Lesson"), select),
    labeled(say("Eğitmenin adı", "Instructor's name"), coach),
    labeled(say("Video dosyası", "Video file"), file),
    btn(say("Derse ekle", "Add to the lesson"), () => void (async () => {
      const got = file.files?.[0];
      if (!got) return void (status.textContent = say("Önce bir video seç.", "Choose a video first."));
      try {
        await keepVideo({ lessonId: select.value, coach: coach.value.trim(), file: got });
        status.textContent = say("Eklendi. Dersi açınca görünür.", "Added. It shows when you open the lesson.");
        file.value = "";
        await paint();
      } catch {
        status.textContent = say("Kaydedilemedi. Diskte yer kalmamış olabilir.", "It could not be kept. The disk may be full.");
      }
    })()),
    status,
    list,
  );
  return box;
}

/** Fills the slot if this lesson has a video. The address is given back when the page goes. */
export function lessonVideo(lessonId: string, lang: Lang): HTMLElement {
  const slot = el("div", "lesson-video");
  void videoFor(lessonId).then((v) => {
    if (!v || !slot.isConnected) return;
    const url = URL.createObjectURL(v.file);
    const video = Object.assign(document.createElement("video"), { src: url, controls: true, playsInline: true, preload: "metadata" });
    const gone = new MutationObserver(() => {
      if (slot.isConnected) return;
      URL.revokeObjectURL(url);
      gone.disconnect();
    });
    gone.observe(document.body, { childList: true, subtree: true });
    slot.append(video, text("p", "muted", v.coach || (lang === "tr" ? "Eğitmen videosu" : "Instructor video")));
  }, () => undefined);
  return slot;
}
