const DURATION = 520;

function applyTheme() {
  const root = document.documentElement;
  const next = root.dataset.theme === "light" ? "dark" : "light";
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {}
}

/* Swaps the theme behind a circle that grows from the button that was pressed, or from the
   middle of the screen when there isn't one (the command palette).
   Adapted from Magic UI's Animated Theme Toggler (MIT), https://magicui.design */
export function toggleTheme(origin?: Element) {
  const root = document.documentElement;
  if (root.dataset.themeVt) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduced || typeof document.startViewTransition !== "function") {
    applyTheme();
    return;
  }

  const { innerWidth: vw, innerHeight: vh } = window;
  const rect = origin?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : vw / 2;
  const y = rect ? rect.top + rect.height / 2 : vh / 2;
  const radius = Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));

  // Percentages, because Chrome misplaces px values here on fractional display scales.
  const at = `${(x / vw) * 100}% ${(y / vh) * 100}%`;
  const from = `circle(0% at ${at})`;
  const to = `circle(${(radius / (Math.hypot(vw, vh) / Math.SQRT2)) * 100}% at ${at})`;

  root.dataset.themeVt = "on";
  root.style.setProperty("--theme-vt-from", from);
  root.style.setProperty("--theme-vt-duration", `${DURATION}ms`);
  let reveal: Animation | undefined;

  const transition = document.startViewTransition(applyTheme);
  transition.ready
    .then(() => {
      reveal = root.animate(
        { clipPath: [from, to] },
        { duration: DURATION, easing: "ease-in-out", fill: "forwards", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
  transition.finished
    .catch(() => {})
    .finally(() => {
      reveal?.cancel();
      delete root.dataset.themeVt;
      root.style.removeProperty("--theme-vt-from");
      root.style.removeProperty("--theme-vt-duration");
    });
}

// Runs before first paint so a saved light theme never flashes dark.
export const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;
