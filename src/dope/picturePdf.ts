/** One picture on one page. Pictures carry every letter, the built-in PDF fonts lack ğ, ş, ı and Cyrillic. */
export function picturePdf(jpeg: Uint8Array, widthPx: number, heightPx: number): Blob {
  const landscape = widthPx > heightPx;
  // A picture drawn 8.5 by 11 goes on US Letter, every other on A4.
  const [long, short] = Math.abs(Math.max(widthPx, heightPx) / Math.min(widthPx, heightPx) - 11 / 8.5) < 0.01 ? [792, 612] : [842, 595];
  const [w, h] = landscape ? [long, short] : [short, long];
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let at = 0;
  const put = (chunk: string | Uint8Array) => {
    const bytes = typeof chunk === "string" ? enc.encode(chunk) : chunk;
    parts.push(bytes);
    at += bytes.length;
  };
  const obj = (n: number, ...body: (string | Uint8Array)[]) => {
    offsets[n] = at;
    put(`${n} 0 obj\n`);
    body.forEach(put);
    put("\nendobj\n");
  };
  const draw = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`;
  put("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents 4 0 R /Resources << /XObject << /P 5 0 R >> >> >>`);
  obj(4, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  obj(5, `<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  const xref = at;
  put(`xref\n0 6\n0000000000 65535 f \n${[1, 2, 3, 4, 5].map((n) => `${String(offsets[n]).padStart(10, "0")} 00000 n \n`).join("")}trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts as BlobPart[], { type: "application/pdf" });
}

export async function canvasPdf(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpeg = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
  if (!jpeg) throw new Error("canvas");
  return picturePdf(new Uint8Array(await jpeg.arrayBuffer()), canvas.width, canvas.height);
}

export function saveFile(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
