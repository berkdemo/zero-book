/** Small teaching pictures. Labels stay in plain words. */

export type LessonPicture = "click" | "zoom" | "eye" | "load" | "direction" | "oring" | "witness";

export function paintLessonVisual(
  canvas: HTMLCanvasElement,
  kind: LessonPicture,
  lang: "tr" | "en",
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 280;
  const h = canvas.clientHeight || 120;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = "#f7f0e0";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#1c1914";
  ctx.font = "13px Source Sans 3, sans-serif";

  if (kind === "click") {
    drawRuler(ctx, 16, 28, w * 0.42, lang === "tr" ? "50 m · bir tık ≈ 0,7 cm" : "50 m · one click ≈ 0.7 cm");
    drawRuler(ctx, 16, 78, w * 0.84, lang === "tr" ? "100 m · bir tık ≈ 1,5 cm" : "100 m · one click ≈ 1.5 cm");
    return;
  }

  if (kind === "zoom") {
    drawScopeCircle(ctx, w * 0.28, h * 0.52, 36, 10, lang === "tr" ? "2× hedef küçük" : "2× target small");
    drawScopeCircle(ctx, w * 0.72, h * 0.52, 36, 22, lang === "tr" ? "7× hedef büyük, artı aynı" : "7× target bigger, cross same");
    return;
  }

  if (kind === "eye") {
    ctx.strokeStyle = "#1c1914";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(w * 0.28, 58, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.28 - 16, 58);
    ctx.lineTo(w * 0.28 + 16, 58);
    ctx.moveTo(w * 0.28, 42);
    ctx.lineTo(w * 0.28, 74);
    ctx.stroke();
    ctx.fillStyle = "#1f4e79";
    ctx.beginPath();
    ctx.arc(w * 0.18, 40, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1914";
    ctx.fillText(lang === "tr" ? "Göz ortada: artı yerinde" : "Eye centred: cross stays", 12, 108);

    ctx.strokeStyle = "#1c1914";
    ctx.beginPath();
    ctx.arc(w * 0.72, 58, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.72 - 8, 58);
    ctx.lineTo(w * 0.72 + 24, 58);
    ctx.moveTo(w * 0.72 + 8, 42);
    ctx.lineTo(w * 0.72 + 8, 74);
    ctx.stroke();
    ctx.fillStyle = "#b4332a";
    ctx.beginPath();
    ctx.arc(w * 0.82, 40, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c1914";
    ctx.fillText(lang === "tr" ? "Göz kayınca artı da kayar" : "Eye off centre: cross walks", w * 0.5, 108);
    return;
  }

  if (kind === "direction") {
    ctx.fillStyle = "#1c1914";
    ctx.fillText(lang === "tr" ? "Yukarı: vuruş yukarı gider" : "UP: hit moves up", 16, 36);
    ctx.fillText(lang === "tr" ? "R: vuruş sağa" : "R: hit moves right", 16, 64);
    ctx.fillText(lang === "tr" ? "Sağdaki vuruş için sola çevir" : "Hit on the right: turn left", 16, 96);
    return;
  }

  if (kind === "oring") {
    ctx.strokeStyle = "#1c1914";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(70, 58, 28, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = "#b4332a";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(70, 58, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#1c1914";
    ctx.fillText(lang === "tr" ? "Kapak altı O-ring" : "O-ring under the cap", 116, 54);
    ctx.fillText(lang === "tr" ? "Fabrika durağı değil" : "Not a factory stop", 116, 78);
    return;
  }

  if (kind === "witness") {
    ctx.strokeStyle = "#3a2a1c";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(24, 58);
    ctx.lineTo(w - 24, 58);
    ctx.stroke();
    ctx.strokeStyle = "#1f4e79";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.38, 28);
    ctx.lineTo(w * 0.38, 88);
    ctx.stroke();
    ctx.fillStyle = "#1c1914";
    ctx.fillText(lang === "tr" ? "Halka ve boruda tek çizgi" : "One line across ring and tube", 16, 112);
    return;
  }

  ctx.strokeStyle = "#3a2a1c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(36, 36);
  ctx.lineTo(36, 88);
  ctx.moveTo(70, 36);
  ctx.lineTo(70, 88);
  ctx.stroke();
  ctx.fillStyle = "#1c1914";
  ctx.fillText(lang === "tr" ? "Yüklü: tüfek öne yaslı" : "Loaded: rifle leaned forward", 16, 112);
  ctx.setLineDash([4, 3]);
  ctx.beginPath();
  ctx.moveTo(w * 0.58, 40);
  ctx.lineTo(w * 0.58, 88);
  ctx.moveTo(w * 0.72, 40);
  ctx.lineTo(w * 0.72, 88);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillText(lang === "tr" ? "Yüksüz: her atış başka oturur" : "Unloaded: each shot sits differently", w * 0.46, 112);
}

function drawRuler(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, label: string): void {
  ctx.strokeStyle = "#3a2a1c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 8);
  ctx.lineTo(x, y + 8);
  ctx.moveTo(x + len, y - 8);
  ctx.lineTo(x + len, y + 8);
  ctx.stroke();
  ctx.fillStyle = "#1c1914";
  ctx.fillText(label, x, y - 12);
}

function drawScopeCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  target: number,
  label: string,
): void {
  ctx.strokeStyle = "#1a1612";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#f7f1e4";
  ctx.fillRect(cx - target, cy - target, target * 2, target * 2);
  ctx.strokeStyle = "#1c1914";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 16, cy);
  ctx.lineTo(cx + 16, cy);
  ctx.moveTo(cx, cy - 16);
  ctx.lineTo(cx, cy + 16);
  ctx.stroke();
  ctx.fillStyle = "#1c1914";
  ctx.fillText(label, cx - radius, cy + radius + 16);
}
