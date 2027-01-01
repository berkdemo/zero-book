/** Records what a canvas shows into a small video file, in the browser itself. Nothing leaves the machine. */

/** The first video format this browser can write, or null when it can write none. */
export function videoType(): string | null {
  if (typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) return null;
  return ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

const LONGEST_MS = 30_000;

/** Films until `over` says so, with half a second more so the hit is seen. */
export function recordCanvas(canvas: HTMLCanvasElement, type: string, over: () => boolean): Promise<Blob | null> {
  return new Promise((done) => {
    const stream = canvas.captureStream(30);
    const end = (film: Blob | null) => {
      for (const track of stream.getTracks()) track.stop();
      done(film);
    };
    try {
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
      const parts: Blob[] = [];
      recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
      recorder.onerror = () => end(null);
      recorder.onstop = () => end(parts.length ? new Blob(parts, { type: type.split(";")[0] }) : null);
      recorder.start(250);
      const from = performance.now();
      const look = window.setInterval(() => {
        if (!over() && performance.now() - from < LONGEST_MS) return;
        window.clearInterval(look);
        window.setTimeout(() => recorder.state !== "inactive" && recorder.stop(), 500);
      }, 100);
    } catch {
      end(null);
    }
  });
}
