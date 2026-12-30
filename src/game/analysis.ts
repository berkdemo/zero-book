export interface GroupShot {
  xM: number;
  yM: number;
}

export interface GroupNote {
  id: string;
  tr: string;
  en: string;
}

/** Read the shape of a group. Causes are hints, not a diagnosis. */
export function analyzeGroup(shots: GroupShot[]): GroupNote[] {
  if (shots.length < 3) return [];
  const cx = shots.reduce((s, p) => s + p.xM, 0) / shots.length;
  const cy = shots.reduce((s, p) => s + p.yM, 0) / shots.length;
  const dx = shots.map((p) => p.xM - cx);
  const dy = shots.map((p) => p.yM - cy);
  const sx = Math.sqrt(dx.reduce((s, v) => s + v * v, 0) / shots.length);
  const sy = Math.sqrt(dy.reduce((s, v) => s + v * v, 0) / shots.length);
  const notes: GroupNote[] = [];

  if (sy > sx * 1.45) {
    notes.push({
      id: "vertical",
      tr: "Grup dikey uzuyor. Nefes durağını kaçırmak veya omuz baskısı değişmek sık sebeptir.",
      en: "The group is tall. Missing the respiratory pause, or a changing shoulder pressure, often does this.",
    });
  }
  if (sx > sy * 1.45) {
    notes.push({
      id: "horizontal",
      tr: "Grup yatay uzuyor. Tetiği yana çekmek veya değişen rüzgâr sık sebeptir.",
      en: "The group is wide. Jerking the trigger sideways, or a changing wind, often does this.",
    });
  }

  let flyer = -1;
  let flyerDist = 0;
  shots.forEach((p, i) => {
    const d = Math.hypot(p.xM - cx, p.yM - cy);
    if (d > flyerDist) {
      flyerDist = d;
      flyer = i;
    }
  });
  const others = shots.filter((_, i) => i !== flyer);
  if (others.length >= 2) {
    const ox = others.reduce((s, p) => s + p.xM, 0) / others.length;
    const oy = others.reduce((s, p) => s + p.yM, 0) / others.length;
    const core = Math.max(...others.map((p) => Math.hypot(p.xM - ox, p.yM - oy)));
    if (flyerDist > core * 2.2 && flyerDist > 0.015) {
      notes.push({
        id: "flyer",
        tr: "Bir atış gruptan kopmuş. O atışı çağır: tetik, nefes veya yanak kaynağı.",
        en: "One shot left the group. Call that shot: trigger, breath, or cheek weld.",
      });
    }
  }

  if (shots.length >= 4) {
    const first = shots[0];
    const restY = shots.slice(1).reduce((s, p) => s + p.yM, 0) / (shots.length - 1);
    if (first.yM - restY > 0.012) {
      notes.push({
        id: "cold",
        tr: "İlk atış diğerlerinden yüksek. Soğuk namlu böyle davranabilir; sıfırı tek soğuk atışa göre bozma.",
        en: "The first shot sits high of the rest. A cold bore can do that; do not wreck the zero on one cold shot.",
      });
    }
  }

  if (!notes.length) {
    notes.push({
      id: "even",
      tr: "Grup yuvarlak. Sapma varsa bu nişan veya sıfırdır, tek bir kötü atış değil.",
      en: "The group is round. If it is off the mark, that is the zero, not one bad shot.",
    });
  }
  return notes;
}
