export interface ReplaySample {
  t: number;
  breath: number;
  trigger: number;
  wobbleX: number;
  wobbleY: number;
}

export interface ShotReplay {
  samples: ReplaySample[];
  quality: number;
  xM: number;
  yM: number;
  cold: boolean;
}

export function emptyReplay(): ShotReplay {
  return { samples: [], quality: 0, xM: 0, yM: 0, cold: false };
}
