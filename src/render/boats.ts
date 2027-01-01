/** Three sailing boats and a row of buoys off the coastal range. All of them lie well to the side of the firing line. */
import * as THREE from "three";

/** Height of the water in `rangeEnv.ts`. */
const WATER_Y = -0.75;
/** Nothing floats nearer than this to the line of fire, degrees from it at the bench. */
export const CLEAR_DEG = 30;

/** Right of the line and downrange, metres, and the way a boat points, radians. */
export const BOATS: [number, number, number][] = [[410, 490, 0.5], [620, 860, -0.4], [960, 930, 2.6]];
export const BUOYS: [number, number][] = [[170, 60], [190, 130], [215, 205], [245, 285], [280, 370]];

export function boats(shore: number): THREE.Group {
  const g = new THREE.Group();
  const paint = (color: string) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide });
  const [white, sail, wood, red] = ["#e9e6dc", "#f4f0e4", "#6b4d33", "#b5382a"].map(paint);
  const hull = new THREE.Shape([[-4.2, 0.95], [-3.9, -0.3], [2.6, -0.3], [4.9, 1.15]].map(([x, y]) => new THREE.Vector2(x, y)));
  const hullGeo = new THREE.ExtrudeGeometry(hull, { depth: 1.5, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.5, bevelSegments: 2 }).translate(0, 0, -0.75);
  const main = new THREE.ShapeGeometry(new THREE.Shape([[0, 2], [0, 11.4], [-4, 2.1]].map(([x, y]) => new THREE.Vector2(x, y))));
  const jib = new THREE.ShapeGeometry(new THREE.Shape([[0.35, 9.6], [4.6, 1.5], [0.5, 2]].map(([x, y]) => new THREE.Vector2(x, y))));
  const mast = new THREE.CylinderGeometry(0.06, 0.09, 11.2, 8).translate(0.1, 6.4, 0);
  for (const [x, far, turn] of BOATS) {
    const boat = new THREE.Group();
    boat.add(new THREE.Mesh(hullGeo, white), new THREE.Mesh(mast, wood), new THREE.Mesh(main, sail), new THREE.Mesh(jib, sail));
    boat.position.set(shore + x, WATER_Y, -far);
    // Off the sea wind, so each leans a little.
    boat.rotation.set(0.1, turn, 0);
    g.add(boat);
  }
  const float = new THREE.LatheGeometry([[0, -0.2], [0.62, -0.1], [0.66, 0.35], [0.2, 0.7], [0.12, 1.9], [0, 2]].map(([r, y]) => new THREE.Vector2(r, y)), 16);
  for (const [x, far] of BUOYS) {
    const buoy = new THREE.Mesh(float, red);
    buoy.position.set(shore + x, WATER_Y, -far);
    g.add(buoy);
  }
  return g;
}
