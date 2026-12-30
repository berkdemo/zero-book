/**
 * Phase 3: a photo of a real target becomes the same group the bench measures.
 * The MVP does not read photos yet. Callers should keep using dragged markers.
 * Reference photo for that later work: docs/reference/mishen-4-v.jpg
 * (owner's Мішень №4 V, group in the 10/9, drifting low-left).
 */
export interface DetectedHole {
  xM: number;
  yM: number;
}

export interface TargetPhotoResult {
  holes: DetectedHole[];
  scaleKnown: boolean;
}

export async function detectHoles(_file: File): Promise<TargetPhotoResult> {
  return { holes: [], scaleKnown: false };
}
