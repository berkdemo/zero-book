/** Short pointers for the first visit to the range: one control, one sentence, gone as soon as the player does it. */
import { btn, el, text } from "./dom";

export interface Callout {
  /** The control it points at. */
  at: string;
  words: () => string;
  /** Stand to the left of the control instead of above or below it. */
  left?: boolean;
  /** True once the player has done it. */
  done: () => boolean;
}

export class Callouts {
  private steps: Callout[];
  private at = 0;
  private box = el("div", "callout");
  private words = text("p", "", "");
  private count = text("small", "", "");
  private skip: HTMLButtonElement;
  private finish: () => void;
  private shown = -1;

  constructor(steps: Callout[], skipWord: () => string, finish: () => void) {
    this.steps = steps;
    this.finish = finish;
    this.skip = btn("", () => this.end(), "quiet");
    this.skipWord = skipWord;
    this.box.setAttribute("role", "status");
    // While the mouse steers the rifle it cannot press a button, so Enter does the same.
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Enter" || !this.box.isConnected || (e.target as HTMLElement).closest?.("input, select, textarea, button")) return;
      e.preventDefault();
      this.end();
    });
    const row = el("div", "row");
    row.append(this.count, this.skip);
    this.box.append(this.words, row);
  }
  private skipWord: () => string;

  /** Ends the tour from a gamepad. False when nothing is up. */
  leave(): boolean {
    if (!this.box.isConnected) return false;
    this.end();
    return true;
  }

  private end(): void {
    this.at = this.steps.length;
    this.box.remove();
    this.finish();
  }

  hide(): void {
    this.box.remove();
    this.shown = -1;
  }

  /** Once a frame while the range is up. */
  tick(): void {
    if (this.at >= this.steps.length) return;
    const step = this.steps[this.at];
    if (step.done()) {
      this.at++;
      if (this.at >= this.steps.length) this.end();
      return;
    }
    const goal = document.querySelector<HTMLElement>(step.at);
    const r = goal?.getBoundingClientRect();
    if (!r || !r.width) return this.hide();
    if (this.shown !== this.at || !this.box.isConnected) {
      this.shown = this.at;
      this.words.textContent = step.words();
      this.count.textContent = `${this.at + 1} / ${this.steps.length}`;
      this.skip.textContent = this.skipWord();
      document.body.append(this.box);
    }
    // A hand that moves from the mouse to a gamepad gets the other words.
    const [words, skip] = [step.words(), this.skipWord()];
    if (this.words.textContent !== words) this.words.textContent = words;
    if (this.skip.textContent !== skip) this.skip.textContent = skip;
    // Beside the control, on the side away from the middle, so it never covers the target.
    const b = this.box.getBoundingClientRect();
    const [w, h] = [window.innerWidth, window.innerHeight];
    const cx = r.left + r.width / 2;
    if (step.left) {
      this.box.style.translate = `${Math.round(r.left - b.width - 14)}px ${Math.round(r.top)}px`;
      this.box.className = "callout left";
      return;
    }
    const above = r.top + r.height / 2 > h * 0.6;
    const x = Math.max(10, Math.min(w - b.width - 10, cx - b.width / 2));
    const y = above ? r.top - b.height - 14 : r.bottom + 14;
    this.box.style.translate = `${Math.round(x)}px ${Math.round(Math.max(10, Math.min(h - b.height - 10, y)))}px`;
    this.box.style.setProperty("--tip", `${Math.round(Math.max(18, Math.min(b.width - 18, cx - x)))}px`);
    this.box.className = `callout${above ? " above" : ""}`;
  }
}
