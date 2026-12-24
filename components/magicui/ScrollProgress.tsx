"use client";

import { useScroll } from "motion/react";
import * as m from "motion/react-m";

/* Reading progress along the bottom edge of the header.
   Adapted from Magic UI's Scroll Progress (MIT), https://magicui.design */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  return <m.div className="scroll-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />;
}
