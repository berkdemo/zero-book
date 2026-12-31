/** The cleaning mat: drag the rod through the bore from the chamber. Buttons do the same for keyboards. */
import { btn, el, text } from "./dom";
import { CLEAN, soak, SOAK_S, startBore, stroke, type Tool, type Verdict } from "./game/cleaning";

type Lang = "tr" | "en";

const TOOLS: Record<Tool, Record<Lang, string>> = {
  solvent: { tr: "Solventli bez", en: "Solvent patch" },
  brush: { tr: "Bronz fırça", en: "Bronze brush" },
  dry: { tr: "Kuru bez", en: "Dry patch" },
  oil: { tr: "Yağlı bez", en: "Oiled patch" },
};

const SAY: Record<Verdict, Record<Lang, string>> = {
  good: { tr: "Güzel. Çubuk fişek yatağından girdi, namlu ağzından çıktı.", en: "Good. In at the chamber, out at the muzzle." },
  dryBrush: { tr: "Kuru namluda fırça işe yaramaz. Önce solventli bez.", en: "A brush does nothing in a dry bore. Solvent first." },
  tooSoon: { tr: "Solvent daha yeni sürüldü. Biraz beklersen fırça çok daha fazlasını söker.", en: "The solvent has only just gone in. Wait a little and the brush takes far more with it." },
  wrongWay: { tr: "Ters yön. Namlu ağzından giren çubuk, merminin tüfekten çıktığı kenarı aşındırır. Grup oradan bozulur.", en: "Wrong way. A rod from the muzzle wears the edge the bullet leaves by, and that edge makes the group." },
  stillDirty: { tr: "Bez hâlâ kirli çıktı. Solvent, bekle, fırça, kuru bez; temiz çıkana kadar.", en: "The patch still comes out dirty. Solvent, wait, brush, dry patch, until it is clean." },
  done: { tr: "Bitti. Atıştan önce bir kuru bez geçir: yağlı namlu ilk atışı kaydırır. Temiz namlu da ilk bir iki mermiyi başka yere atar.", en: "Done. Run a dry patch before you shoot, because oil moves the first shot. A clean bore also throws its first round or two." },
};

export function cleanSheet(lang: Lang, rounds: number, finished: () => void): HTMLElement[] {
  const bore = startBore(rounds);
  let tool: Tool = "solvent";
  let done = false;
  /** Rod tip along the drawing: 0 is the chamber, 1 the muzzle. */
  let rod = -0.1;
  let from: number | null = null;
  let patch: number | null = null;
  const canvas = document.createElement("canvas");
  canvas.className = "clean-bore";
  const say = text("p", "note", lang === "tr" ? "Tüfek boş, sürgü çıktı. Aleti seç, soldaki yataktan tutup sağa, namlu ağzına kadar it." : "The rifle is empty and the bolt is out. Pick a tool, then push it from the chamber on the left to the muzzle on the right.");
  say.setAttribute("role", "status");
  const tools = el("div", "stage-turns");
  const draw = () => {
    const w = canvas.clientWidth || 340;
    const h = 130;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const [x0, x1, y] = [26, w - 26, 48];
    ctx.fillStyle = "#3a3e42";
    ctx.fillRect(x0, y - 20, x1 - x0, 40);
    // The bore, cut open. Fouling is the dark layer on both walls.
    ctx.fillStyle = "#b9bdc0";
    ctx.fillRect(x0, y - 9, x1 - x0, 18);
    ctx.fillStyle = `rgba(30, 24, 18, ${0.15 + bore.carbon * 0.8})`;
    const thick = 1 + bore.carbon * 4;
    ctx.fillRect(x0, y - 9, x1 - x0, thick);
    ctx.fillRect(x0, y + 9 - thick, x1 - x0, thick);
    if (bore.wet) {
      ctx.fillStyle = "rgba(90, 170, 200, 0.35)";
      ctx.fillRect(x0, y - 9, x1 - x0, 18);
    }
    const tip = x0 + Math.max(-0.08, Math.min(1.06, rod)) * (x1 - x0);
    ctx.fillStyle = "#c9a24a";
    if (from === 1) ctx.fillRect(tip, y - 2, w - tip, 4);
    else ctx.fillRect(0, y - 2, Math.max(0, tip), 4);
    ctx.fillStyle = tool === "brush" ? "#b87333" : tool === "solvent" ? "#8fc3d6" : tool === "oil" ? "#d8c179" : "#f1eee6";
    ctx.fillRect(tip - 9, y - 8, 18, 16);
    ctx.fillStyle = "#c8cdd2";
    ctx.font = '600 13px "Source Sans 3", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(lang === "tr" ? "fişek yatağı" : "chamber", x0, y + 38);
    ctx.textAlign = "right";
    ctx.fillText(lang === "tr" ? "namlu ağzı" : "muzzle", x1, y + 38);
    if (patch !== null) {
      ctx.textAlign = "left";
      ctx.fillText(lang === "tr" ? "son bez" : "last patch", x0, y + 68);
      const grey = Math.round(244 - patch * 200);
      ctx.fillStyle = `rgb(${grey}, ${grey - 4}, ${grey - 10})`;
      ctx.fillRect(x0 + 66, y + 52, 26, 24);
    }
  };
  const push = (fromChamber: boolean) => {
    if (tool !== "brush") patch = Math.min(1, bore.carbon * 1.4);
    const verdict = stroke(bore, tool, fromChamber);
    const minutes = Math.round(bore.soakS / 60);
    say.textContent = SAY[verdict][lang] + (verdict === "good" && tool === "solvent" ? (lang === "tr" ? " Şimdi beş dakika beklesin." : " Now let it work for five minutes.") : "") + (verdict === "good" && tool === "brush" && minutes ? (lang === "tr" ? " Birkaç kez daha geçir, sonra kuru bez." : " A few more passes, then a dry patch.") : "");
    if (verdict === "good" && tool === "dry" && bore.carbon <= CLEAN) say.textContent = lang === "tr" ? "Bez temiz çıktı. Şimdi ince bir yağ." : "The patch came out clean. Now a light coat of oil.";
    if (verdict === "done" && !done) {
      done = true;
      finished();
    }
    draw();
  };
  const paintTools = () => {
    tools.replaceChildren(
      ...(Object.keys(TOOLS) as Tool[]).map((id) => {
        const b = btn(TOOLS[id][lang], () => {
          tool = id;
          paintTools();
          draw();
        }, id === tool ? "" : "quiet");
        b.setAttribute("aria-pressed", String(id === tool));
        return b;
      }),
      btn(lang === "tr" ? "5 dakika bekle" : "Wait 5 minutes", () => {
        soak(bore, SOAK_S);
        say.textContent = bore.wet ? (lang === "tr" ? "Solvent kiri yumuşattı. Fırça zamanı." : "The solvent has softened the dirt. Time for the brush.") : lang === "tr" ? "Namluda solvent yok, beklemek bir şey değiştirmez." : "There is no solvent in the bore, so waiting changes nothing.";
      }, "quiet"),
      btn(lang === "tr" ? "Çubuğu yataktan it" : "Push from the chamber", () => push(true), "quiet"),
    );
  };
  const at = (e: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return (e.clientX - box.left - 26) / (box.width - 52);
  };
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    rod = at(e);
    from = rod < 0.25 ? 0 : rod > 0.75 ? 1 : null;
    draw();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (from === null) return;
    rod = at(e);
    draw();
    if (from === 0 ? rod > 0.97 : rod < 0.03) {
      const ok = from === 0;
      from = null;
      push(ok);
    }
  });
  const drop = () => {
    from = null;
    rod = -0.1;
    draw();
  };
  canvas.addEventListener("pointerup", drop);
  canvas.addEventListener("pointercancel", drop);
  new ResizeObserver(draw).observe(canvas);
  paintTools();
  return [text("p", "muted", lang === "tr" ? `Son temizlikten beri ${rounds} mermi.` : `${rounds} rounds since the last cleaning.`), canvas, tools, say];
}
