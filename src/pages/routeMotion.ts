import { MotionPathPlugin } from "gsap/MotionPathPlugin";

/** Sample a cubic in its own SVG coordinate system. No DOM measurement during scrubbing. */
export function sampler(d: string) {
  const path = MotionPathPlugin.getRawPath(d);
  MotionPathPlugin.cacheRawPathMeasurements(path, 48);
  return (progress: number) => MotionPathPlugin.getPositionOnPath(path, progress, true) as {
    x: number; y: number; angle: number;
  };
}

export const clamp = (t: number) => Math.max(0, Math.min(1, t));

export function ease(t: number) {
  t = clamp(t);
  return t * t * (3 - 2 * t);
}
