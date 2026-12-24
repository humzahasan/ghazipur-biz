"use client";

import { LazyMotion, MotionConfig } from "motion/react";

// Components render with the small `m` elements; the animation engine arrives in its own chunk after load.
const loadFeatures = () => import("./features").then((mod) => mod.default);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
