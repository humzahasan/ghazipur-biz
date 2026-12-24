"use client";

import { useEffect } from "react";

/* GSAP scroll choreography for server-rendered markup. Put it once in a page, then mark elements:
     data-reveal-head   a section heading: its title rises line by line, the rest follows
     data-reveal        a card, stat or row: fades up in a staggered batch
     .timeline          its line draws itself and the dots light up as you scroll
   Nothing is hidden in the HTML. Only elements still below the fold get a starting state, so content
   stays readable without JavaScript, with reduced motion, and if the chunk fails to load. */
export function ScrollMotion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let cancelled = false;
    let ctx: { revert: () => void } | undefined;
    const revert = () => ctx?.revert();

    import("@/lib/gsap").then(({ gsap, ScrollTrigger, SplitText }) => {
      if (cancelled) return;
      ctx = gsap.context(() => {
        const belowFold = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.9;
        const pick = (selector: string) => gsap.utils.toArray<HTMLElement>(selector).filter(belowFold);

        // Opacity rather than visibility, so a link that hasn't appeared yet can still take keyboard focus.
        const items = pick("[data-reveal]");
        if (items.length) {
          gsap.set(items, { opacity: 0, y: 32 });
          ScrollTrigger.batch(items, {
            start: "top 90%",
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, {
                opacity: 1,
                y: 0,
                duration: 0.8,
                ease: "power3.out",
                stagger: 0.09,
                clearProps: "opacity,transform",
              }),
          });
        }

        for (const head of pick("[data-reveal-head]")) {
          const title = head.querySelector("h2");
          if (!title) continue;
          const rest = [...head.children].filter((el) => el !== title);
          const split = SplitText.create(title, { type: "lines", mask: "lines" });
          gsap
            .timeline({ scrollTrigger: { trigger: head, start: "top 85%", once: true }, onComplete: () => split.revert() })
            .from(split.lines, { yPercent: 110, duration: 0.9, ease: "power4.out", stagger: 0.1 })
            .from(rest, { opacity: 0, y: 12, duration: 0.6, ease: "power2.out", stagger: 0.08, clearProps: "all" }, 0.15);
        }

        const timeline = document.querySelector<HTMLElement>(".timeline");
        if (timeline) {
          gsap.fromTo(
            timeline,
            { "--drawn": 0 },
            {
              "--drawn": 1,
              ease: "none",
              scrollTrigger: { trigger: timeline, start: "clamp(top 80%)", end: "clamp(bottom 65%)", scrub: 0.5 },
            },
          );
          for (const step of timeline.children) {
            ScrollTrigger.create({ trigger: step, start: "clamp(top 78%)", toggleClass: { targets: step, className: "is-lit" }, end: "max" });
          }
        }
      });
    });

    // Print everything, including what hasn't been scrolled to.
    window.addEventListener("beforeprint", revert);
    return () => {
      cancelled = true;
      window.removeEventListener("beforeprint", revert);
      revert();
    };
  }, []);

  return null;
}
