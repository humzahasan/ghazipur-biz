"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import type { HeroScene } from "./scene";

/* The portrait is plain HTML and stays the largest paint. Once the page has settled, the 3D scene loads
   and takes over from the exact spot the portrait sits in. With reduced motion, data saver or no WebGL,
   the portrait simply stays. */
export function HeroStage() {
  const stage = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const portrait = useRef<HTMLImageElement>(null);
  const scene = useRef<HeroScene | null>(null);
  const [live, setLive] = useState(false);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saveData || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let idle = 0;

    const start = async () => {
      try {
        const { createHeroScene } = await import("./scene");
        if (cancelled || !stage.current || !canvas.current || !portrait.current) return;
        const created = await createHeroScene({
          stage: stage.current,
          canvas: canvas.current,
          portrait: portrait.current,
          onLive: () => setLive(true),
          onLost: () => setLive(false),
        });
        if (cancelled) created.destroy();
        else scene.current = created;
      } catch {
        // No WebGL, or the chunk didn't load: keep the portrait.
      }
    };
    const schedule = () => {
      if ("requestIdleCallback" in window) idle = window.requestIdleCallback(start, { timeout: 2000 });
      else idle = setTimeout(start, 300) as unknown as number;
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idle);
      else clearTimeout(idle);
      scene.current?.destroy();
      scene.current = null;
    };
  }, []);

  const toggle = () => {
    scene.current?.setPlaying(!playing);
    setPlaying(!playing);
  };

  return (
    <figure ref={stage} className={`stage reveal reveal-2${live ? " is-live" : ""}`}>
      <div className="portrait">
        <Image
          ref={portrait}
          src={site.image.src}
          alt={site.name}
          width={site.image.width}
          height={site.image.height}
          sizes="320px"
          priority
        />
      </div>
      <canvas ref={canvas} className="stage-canvas" aria-hidden="true" />
      <figcaption className="stage-caption" hidden={!live}>
        <span>Seven micro-frontends, one page. Tap one to deploy.</span>
        <button type="button" onClick={toggle}>
          {playing ? "Pause" : "Play"}
        </button>
      </figcaption>
    </figure>
  );
}
