/** A new sheet on the stand: outside the old one drops and the next comes up, in the tunnel the rail brings the stand to the line and back. */
import type * as THREE from "three";
import { strike } from "../game/feel";

const SECONDS = { stand: 1.1, rail: 2.6 };
/** The rail stops this far in front of the shooter, metres. */
const REACH_M = 4;

export class FreshSheet {
  private from = 0;
  private at: { paper: THREE.Object3D; stand: THREE.Object3D; y: number; z: number; rail: boolean } | null = null;
  /** The old holes stay on the sheet until it is gone. */
  old = false;

  start(paper: THREE.Object3D, stand: THREE.Object3D, rail: boolean, now: number): void {
    this.end();
    this.from = now;
    this.at = { paper, stand, y: paper.position.y, z: stand.position.z, rail };
    this.old = true;
  }

  /** True once, when the new sheet takes the place of the old one. */
  tick(now: number): boolean {
    const a = this.at;
    if (!a) return false;
    const t = (now - this.from) / (a.rail ? SECONDS.rail : SECONDS.stand);
    if (t >= 1) return this.end();
    // Each way is one move with a wind-up, a quick stroke and a little too far.
    const away = t < 0.5 ? strike(t * 2) : 1 - strike(t * 2 - 1);
    if (a.rail) a.stand.position.z = a.z + (Math.min(-REACH_M, a.z) * -1 - REACH_M) * away;
    else a.paper.position.y = a.y - 1.9 * away;
    if (t < 0.5 || !this.old) return false;
    this.old = false;
    return true;
  }

  /** Puts everything back at once: a shot, another distance or another map does not wait for the sheet. */
  end(): boolean {
    const a = this.at;
    const turned = this.old;
    if (a) [a.paper.position.y, a.stand.position.z] = [a.y, a.z];
    this.at = null;
    this.old = false;
    return turned;
  }
}
