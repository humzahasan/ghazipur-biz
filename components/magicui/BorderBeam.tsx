"use client";

import * as m from "motion/react-m";

/* A light that travels once around its parent's border, then goes out. The parent needs a position and a radius.
   Adapted from Magic UI's Border Beam (MIT), https://magicui.design, which loops forever. */
export function BorderBeam({ size = 90, duration = 4, delay = 0.6 }: { size?: number; duration?: number; delay?: number }) {
  return (
    <div className="border-beam" aria-hidden="true">
      <m.div
        className="border-beam-light"
        style={{ width: size, offsetPath: `rect(0 auto auto 0 round ${size}px)` }}
        initial={{ offsetDistance: "0%", opacity: 0 }}
        animate={{ offsetDistance: "100%", opacity: [0, 1, 1, 0] }}
        transition={{ duration, delay, ease: "linear", opacity: { duration, delay, times: [0, 0.1, 0.85, 1] } }}
      />
    </div>
  );
}
