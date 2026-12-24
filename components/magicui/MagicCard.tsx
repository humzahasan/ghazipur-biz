"use client";

import { useMotionTemplate, useMotionValue, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";

/* A card whose border and surface light up under the pointer.
   Adapted from Magic UI's Magic Card (MIT), https://magicui.design, onto this site's tokens. */
const SIZE = 280;

export function MagicCard({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const reduced = useReducedMotion();
  const x = useMotionValue(-SIZE);
  const y = useMotionValue(-SIZE);

  const border = useMotionTemplate`linear-gradient(var(--surface) 0 0) padding-box, radial-gradient(${SIZE}px circle at ${x}px ${y}px, var(--accent), var(--border) 100%) border-box`;
  const glow = useMotionTemplate`radial-gradient(${SIZE}px circle at ${x}px ${y}px, var(--accent-soft), transparent 100%)`;

  const track = (e: React.PointerEvent<HTMLElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left);
    y.set(e.clientY - rect.top);
  };
  const reset = () => {
    x.set(-SIZE);
    y.set(-SIZE);
  };

  return (
    <m.article
      className={`card magic-card ${className}`}
      style={{ background: border }}
      onPointerEnter={track}
      onPointerMove={track}
      onPointerLeave={reset}
      data-reveal
    >
      <m.div className="magic-card-glow" style={{ background: glow }} aria-hidden="true" />
      {children}
    </m.article>
  );
}
