/* The page the hero scene is made of: a 10-unit wide layout, origin top left, y down.
   Each tile paints its own face onto a canvas, in the same units. */

export type Palette = Record<"surface" | "surface2" | "border" | "text" | "muted" | "accent" | "accentInk", string>;
export type Paint = { ctx: CanvasRenderingContext2D; w: number; h: number; c: Palette; mono: string; version: number; fresh: boolean };
export type TileSpec = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  // How far the tile floats off the page when the scene is scrolled apart.
  depth: number;
  paint?: (p: Paint) => void;
};

export const PAGE = { w: 10, h: 7.2 };
export const RADIUS = 0.2;

const PAD = 0.32;

// Stable per tile and version, so a new deploy visibly ships different content.
function random(seed: number) {
  let s = (seed * 9301 + 49297) % 233280;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, r = h / 2) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(w, 0.01), h, Math.min(r, w / 2, h / 2));
  ctx.fill();
}

function text(p: Paint, value: string, x: number, y: number, color: string, size = 0.3, align: CanvasTextAlign = "left", weight = 500) {
  const { ctx } = p;
  ctx.font = `${weight} ${size}px ${p.mono}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

function label(p: Paint, name: string) {
  text(p, name, PAD, 0.42, p.c.muted);
  text(p, `v${p.version}`, p.w - PAD, 0.42, p.fresh ? p.c.accent : p.c.muted, 0.3, "right");
}

export const TILES: TileSpec[] = [
  {
    id: "nav",
    x: 0,
    y: 0,
    w: 10,
    h: 0.95,
    depth: 1.1,
    paint: (p) => {
      const y = p.h / 2;
      text(p, "humza", PAD, y, p.c.text, 0.34, "left", 600);
      const w = p.ctx.measureText("humza").width;
      text(p, ".", PAD + w, y, p.c.accent, 0.34, "left", 600);
      text(p, "hasan", PAD + w + p.ctx.measureText(".").width, y, p.c.text, 0.34, "left", 600);
      ["Work", "Writing", "About"].reduceRight((x, item) => {
        text(p, item, x, y, p.c.muted, 0.3, "right");
        return x - p.ctx.measureText(item).width - 0.4;
      }, p.w - PAD);
    },
  },
  // No paint: this one carries the portrait from the page.
  { id: "profile", x: 0, y: 1.13, w: 3.9, h: 3.9, depth: 3.2 },
  {
    id: "dashboard",
    x: 4.08,
    y: 1.13,
    w: 5.92,
    h: 2.3,
    depth: 2,
    paint: (p) => {
      label(p, "dashboard");
      const next = random(p.version * 7 + 3);
      const count = 12;
      const gap = 0.14;
      const width = (p.w - PAD * 2 - gap * (count - 1)) / count;
      const peak = Math.floor(next() * 5) + 6;
      for (let i = 0; i < count; i++) {
        const height = i === peak ? 1.2 : 0.3 + next() * 0.7;
        bar(p.ctx, PAD + i * (width + gap), p.h - 0.3 - height, width, height, i === peak ? p.c.accent : p.c.border, 0.07);
      }
    },
  },
  {
    id: "player",
    x: 4.08,
    y: 3.61,
    w: 2.87,
    h: 1.42,
    depth: 2.7,
    paint: (p) => {
      label(p, "player");
      const { ctx } = p;
      const y = 0.96;
      ctx.fillStyle = p.c.text;
      ctx.beginPath();
      ctx.moveTo(PAD, y - 0.19);
      ctx.lineTo(PAD + 0.32, y);
      ctx.lineTo(PAD, y + 0.19);
      ctx.fill();
      const x = PAD + 0.55;
      const w = p.w - PAD - x;
      bar(ctx, x, y - 0.05, w, 0.1, p.c.border);
      bar(ctx, x, y - 0.05, w * (0.25 + random(p.version)() * 0.6), 0.1, p.c.accent);
    },
  },
  {
    id: "quiz",
    x: 7.13,
    y: 3.61,
    w: 2.87,
    h: 1.42,
    depth: 1.5,
    paint: (p) => {
      label(p, "quiz");
      const next = random(p.version * 3);
      const answer = p.version % 3;
      for (let i = 0; i < 3; i++) {
        const y = 0.72 + i * 0.21;
        bar(p.ctx, PAD, y, 0.12, 0.12, i === answer ? p.c.accent : p.c.border);
        bar(p.ctx, PAD + 0.26, y + 0.01, 0.8 + next() * 1.1, 0.1, i === answer ? p.c.text : p.c.border);
      }
    },
  },
  {
    id: "statements",
    x: 0,
    y: 5.21,
    w: 5.4,
    h: 1.99,
    depth: 1.6,
    paint: (p) => {
      label(p, "statements");
      const next = random(p.version * 11);
      for (let i = 0; i < 4; i++) {
        const y = 0.84 + i * 0.27;
        bar(p.ctx, PAD, y, 1.4 + next() * 1.5, 0.1, p.c.border);
        const w = 0.45 + next() * 0.5;
        bar(p.ctx, p.w - PAD - w, y, w, 0.1, p.c.muted);
      }
    },
  },
  {
    id: "payments",
    x: 5.58,
    y: 5.21,
    w: 4.42,
    h: 1.99,
    depth: 2.4,
    paint: (p) => {
      label(p, "payments");
      bar(p.ctx, PAD, 0.92, 1.2 + random(p.version * 5)() * 0.6, 0.16, p.c.text);
      bar(p.ctx, PAD, 1.36, 0.95, 0.1, p.c.border);
      bar(p.ctx, p.w - PAD - 1.45, 0.98, 1.45, 0.62, p.c.accent, 0.31);
      text(p, "Pay", p.w - PAD - 0.725, 1.3, p.c.accentInk, 0.3, "center", 600);
    },
  },
];

// The order tiles ship in when nobody is clicking.
export const DEPLOY_ORDER = ["dashboard", "payments", "player", "statements", "quiz", "nav"];
