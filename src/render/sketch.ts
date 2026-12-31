/** Lesson pictures drawn the way an instructor draws on a notepad: uneven lines, handwriting, one idea each. */

export type SketchKind = "moa" | "clicks" | "drop" | "drift" | "clock" | "cant";

const INK = "#26211a";
const RED = "#b4332a";
const BLUE = "#1f4e79";

export function paintSketch(canvas: HTMLCanvasElement, kind: SketchKind, lang: "tr" | "en"): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const say = (a: string, b: string) => (lang === "tr" ? a : b);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = canvas.clientWidth || 320;
  const [w, h] = [360, 190];
  const k = width / w;
  Object.assign(canvas, { width: Math.round(width * dpr), height: Math.round(h * k * dpr) });
  canvas.style.height = `${h * k}px`;
  ctx.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  ctx.fillStyle = "#fbf7ec";
  ctx.fillRect(0, 0, w, h);
  ctx.lineCap = ctx.lineJoin = "round";

  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
  /** A line a hand would draw: it leaves the ruler by up to a pixel or so and never the same way twice. */
  const pen = (points: [number, number][], color = INK, thick = 1.8, dash = false) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = thick;
    ctx.setLineDash(dash ? [7, 6] : []);
    ctx.beginPath();
    points.forEach(([x, y], i) => {
      if (!i) return ctx.moveTo(x, y);
      const [px, py] = points[i - 1];
      const n = Math.max(1, Math.round(Math.hypot(x - px, y - py) / 22));
      for (let s = 1; s <= n; s++) ctx.lineTo(px + ((x - px) * s) / n + rnd() * 0.8, py + ((y - py) * s) / n + rnd() * 0.8);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const ring = (x: number, y: number, r: number, color = INK, thick = 1.8) =>
    pen(Array.from({ length: 25 }, (_, i) => [x + Math.cos((i / 24) * 6.4) * r, y + Math.sin((i / 24) * 6.4) * r]), color, thick);
  const arrow = (x1: number, y1: number, x2: number, y2: number, color = INK, thick = 2.2) => {
    pen([[x1, y1], [x2, y2]], color, thick);
    const a = Math.atan2(y2 - y1, x2 - x1);
    pen([[x2 - 9 * Math.cos(a - 0.5), y2 - 9 * Math.sin(a - 0.5)], [x2, y2], [x2 - 9 * Math.cos(a + 0.5), y2 - 9 * Math.sin(a + 0.5)]], color, thick);
  };
  const write = (words: string, x: number, y: number, color = INK, size = 20, align: CanvasTextAlign = "left") => {
    ctx.font = `600 ${size}px Caveat, cursive`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(words, x, y, w - 12);
  };
  const cm = (moa: number, m: number) => (Math.tan(((moa / 60) * Math.PI) / 180) * m * 100).toFixed(1).replace(".", lang === "tr" ? "," : ".");
  const rifle = (x: number, y: number) => pen([[x, y + 8], [x + 12, y + 1], [x + 58, y], [x + 58, y + 3], [x + 26, y + 5], [x + 22, y + 13]], INK, 2.6);

  if (kind === "moa") {
    rifle(6, 92);
    pen([[66, 93], [338, 40]], INK, 1.4);
    pen([[66, 93], [338, 146]], INK, 1.4);
    for (const [m, x] of [[50, 134], [100, 202], [200, 338]] as const) {
      const r = ((x - 66) * 53) / 272;
      pen([[x, 93 - r], [x, 93 + r]], RED, 3);
      write(`${m} m`, x, 93 + r + 18, INK, 18, "center");
      write(`${cm(1, m)} cm`, x - 4, 93 - r - 7, RED, 19, "center");
    }
    write(say("1 MOA hep aynı açı. Uzakta daha çok santim eder.", "1 MOA is always the same angle. Far away it is more cm."), w / 2, 184, BLUE, 19, "center");
  } else if (kind === "clicks") {
    for (const [i, m] of [50, 100].entries()) {
      const x = 90 + i * 180;
      ring(x, 74, 52);
      ring(x, 74, 26);
      const step = 11 * (i + 1);
      for (let c = 0; c < 3; c++) ring(x, 74 - c * step, 3, RED, 3);
      arrow(x + 16, 74, x + 16, 74 - step, BLUE);
      write(`${cm(0.5, m)} cm`, x + 24, 74 - step / 2 + 6, BLUE, 20);
      write(`${m} m`, x, 148, INK, 21, "center");
    }
    write(say("Bir tık (0,5 MOA): mesafe iki katı, yol iki katı.", "One click (0.5 MOA): twice the distance, twice the step."), w / 2, 182, INK, 19, "center");
  } else if (kind === "drop") {
    rifle(6, 104);
    pen([[30, 92], [346, 92]], BLUE, 1.6, true);
    pen(Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      return [64 + t * 282, 105 - 77 * t + 82 * t * t] as [number, number];
    }), RED, 2.4);
    write(say("göz çizgisi", "line of sight"), 272, 84, BLUE);
    write(say("mermi", "bullet"), 176, 78, RED);
    ring(126, 92, 5, INK);
    ring(267, 92, 5, INK);
    write(say("ilk kesişme", "first crossing"), 96, 140, INK, 18);
    write(say("sıfır", "zero"), 250, 126, INK, 18);
    write(say("Mermi göz çizgisini iki kez keser. Sonra hep düşer.", "The bullet crosses the line of sight twice, then only falls."), w / 2, 180, INK, 19, "center");
  } else if (kind === "drift") {
    rifle(6, 84);
    pen([[66, 85], [336, 85]], BLUE, 1.6, true);
    pen(Array.from({ length: 26 }, (_, i) => {
      const t = i / 25;
      return [66 + t * 270, 85 + 52 * t * t] as [number, number];
    }), RED, 2.4);
    for (const x of [130, 200, 270]) arrow(x, 24, x, 58, INK);
    write(say("rüzgâr", "wind"), 66, 42, INK, 22);
    arrow(344, 88, 344, 132, RED);
    write(say("sapma", "drift"), 288, 154, RED);
    write(say("İki kat mesafede sapma iki kattan fazla.", "At twice the distance the drift is more than twice."), w / 2, 182, INK, 19, "center");
  } else if (kind === "clock") {
    ring(92, 92, 66);
    for (const c of [12, 3, 6, 9]) write(String(c), 92 + Math.sin((c / 6) * Math.PI) * 80, 99 - Math.cos((c / 6) * Math.PI) * 80, INK, 20, "center");
    arrow(150, 92, 104, 92, RED, 3);
    arrow(126, 40, 101, 78, BLUE, 3);
    arrow(92, 32, 92, 74, INK, 2);
    write(say("3 ve 9: tam değer", "3 and 9: full value"), 186, 52, RED, 21);
    write(say("1, 2, 4, 5: yaklaşık yarısı", "1, 2, 4, 5: about half"), 186, 90, BLUE, 18);
    write(say("12 ve 6: yana itmez", "12 and 6: no push"), 186, 128, INK, 21);
    write(say("Hedef 12 yönünde", "The target is at 12"), 186, 166, INK, 18);
  } else {
    for (const [i, lean] of [0, 0.22].entries()) {
      const x = 92 + i * 176;
      const y = 80;
      ring(x, y, 54);
      for (const a of [0, Math.PI / 2]) {
        const [c, s] = [Math.cos(a + lean), Math.sin(a + lean)];
        pen([[x - c * 50, y - s * 50], [x + c * 50, y + s * 50]], INK, 1.6);
      }
      ring(x - Math.sin(lean) * 40, y + Math.cos(lean) * 0 + (i ? 4 : 0), 3.5, RED, 3.5);
      write(i ? say("yatık", "canted") : say("düz", "level"), x, 156, i ? RED : BLUE, 21, "center");
    }
    write(say("Tüfek yatınca kulenin yukarısı yana da gider.", "On a canted rifle, up on the turret also goes sideways."), w / 2, 183, INK, 19, "center");
  }
}
