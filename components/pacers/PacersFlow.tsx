"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./pacers.css";

/* A live run of PACERS: one ticket moves through the six steps, gets sent back
   once at Check and once at Review, and ships. Each beat either dwells on a step
   or travels along a connector. Positions come from the rendered SVG paths, so
   the dot always follows the drawn line. */

type StepKey = "P" | "A" | "C" | "E" | "R" | "S";
type Tone = "neutral" | "warn" | "good";
type EdgeKey = "PA" | "AC" | "CA" | "CE" | "ER" | "RE" | "RS";

type Beat =
  | {
      kind: "dwell";
      step: StepKey;
      ms: number;
      log: string;
      tone?: Tone;
      artifact?: string;
      slices?: boolean;
    }
  | { kind: "move"; edge: EdgeKey; ms: number; tone?: Tone };

const STEPS: Record<StepKey, { name: string; role: string; who: "you" | "ai"; icon: string }> = {
  P: { name: "Prime", role: "goal + guardrails", who: "you", icon: "✎" },
  A: { name: "Architect", role: "planner", who: "ai", icon: "◇" },
  C: { name: "Check", role: "read the plan", who: "you", icon: "✓" },
  E: { name: "Execute", role: "builder", who: "ai", icon: "▸" },
  R: { name: "Review", role: "fresh-eyes reviewer", who: "ai", icon: "◎" },
  S: { name: "Ship", role: "final read, PR", who: "you", icon: "⇡" },
};

const ORDER: StepKey[] = ["P", "A", "C", "E", "R", "S"];

const BEATS: Beat[] = [
  { kind: "dwell", step: "P", ms: 1700, log: "You write a four-line brief: what's wanted, done when, what must not change.", artifact: "brief" },
  { kind: "move", edge: "PA", ms: 900 },
  { kind: "dwell", step: "A", ms: 1700, log: "Planner reads the code and drafts a plan. No code yet.", artifact: "plan v1" },
  { kind: "move", edge: "AC", ms: 900 },
  { kind: "dwell", step: "C", ms: 1700, log: "You spot an open question: server or client sorting? Sent back.", tone: "warn" },
  { kind: "move", edge: "CA", ms: 900, tone: "warn" },
  { kind: "dwell", step: "A", ms: 1300, log: "Planner revises: sorting moves to the API.", artifact: "plan v2" },
  { kind: "move", edge: "AC", ms: 900 },
  { kind: "dwell", step: "C", ms: 1300, log: "Plan looks right. Approved.", tone: "good" },
  { kind: "move", edge: "CE", ms: 900 },
  { kind: "dwell", step: "E", ms: 2600, log: "Builder works slice by slice, running each one.", slices: true, artifact: "4 slices" },
  { kind: "move", edge: "ER", ms: 800 },
  { kind: "dwell", step: "R", ms: 1800, log: "Reviewer in a new chat finds 2 issues: stale rows on error, a re-render per keystroke.", tone: "warn" },
  { kind: "move", edge: "RE", ms: 900, tone: "warn" },
  { kind: "dwell", step: "E", ms: 1300, log: "Builder fixes both." },
  { kind: "move", edge: "ER", ms: 800 },
  { kind: "dwell", step: "R", ms: 1200, log: "Second pass is clean.", tone: "good" },
  { kind: "move", edge: "RS", ms: 800 },
  { kind: "dwell", step: "S", ms: 2400, log: "You do the final read and raise the PR. Shipped.", tone: "good", artifact: "PR" },
];

/* Two layouts: a wide swimlane (lanes as rows) and a phone layout (lanes as columns). */
type Layout = {
  w: number;
  h: number;
  box: { w: number; h: number };
  nodes: Record<StepKey, { x: number; y: number }>;
  edges: Record<EdgeKey, string>;
  lanes: { you: [number, number, number, number]; ai: [number, number, number, number] };
  laneLabels: { you: [number, number, "start" | "end"]; ai: [number, number, "start" | "end"] };
  edgeLabels: { edge: EdgeKey; x: number; y: number; text: string; anchor?: "start" | "middle" | "end" }[];
};

const WIDE: Layout = {
  w: 760,
  h: 300,
  box: { w: 124, h: 56 },
  nodes: {
    P: { x: 86, y: 86 },
    A: { x: 210, y: 216 },
    C: { x: 336, y: 86 },
    E: { x: 462, y: 216 },
    R: { x: 640, y: 216 },
    S: { x: 640, y: 86 },
  },
  edges: {
    PA: "M86 114V216H148",
    AC: "M272 216H336V114",
    CA: "M274 86H210V188",
    CE: "M398 86H462V188",
    ER: "M524 216H578",
    RE: "M640 244V276H462V244",
    RS: "M640 188V114",
  },
  lanes: { you: [16, 28, 728, 116], ai: [16, 156, 728, 132] },
  laneLabels: { you: [732, 48, "end"], ai: [732, 176, "end"] },
  edgeLabels: [
    { edge: "CA", x: 242, y: 76, text: "revise" },
    { edge: "CE", x: 430, y: 76, text: "approved" },
    { edge: "RE", x: 551, y: 268, text: "fix" },
    { edge: "RS", x: 650, y: 154, text: "clean", anchor: "start" },
  ],
};

const TALL: Layout = {
  w: 360,
  h: 600,
  box: { w: 136, h: 56 },
  nodes: {
    P: { x: 94, y: 86 },
    A: { x: 266, y: 176 },
    C: { x: 94, y: 266 },
    E: { x: 266, y: 356 },
    R: { x: 266, y: 456 },
    S: { x: 94, y: 546 },
  },
  edges: {
    PA: "M162 86H266V148",
    AC: "M266 204V266H162",
    CA: "M94 238V176H198",
    CE: "M94 294V356H198",
    ER: "M266 384V428",
    RE: "M334 456H350V356H334",
    RS: "M198 456H94V518",
  },
  lanes: { you: [8, 40, 168, 548], ai: [184, 40, 168, 548] },
  laneLabels: { you: [16, 30, "start"], ai: [344, 30, "end"] },
  edgeLabels: [
    { edge: "CA", x: 102, y: 168, text: "revise", anchor: "start" },
    { edge: "CE", x: 102, y: 326, text: "approved", anchor: "start" },
    { edge: "RE", x: 344, y: 412, text: "fix", anchor: "end" },
    { edge: "RS", x: 180, y: 448, text: "clean", anchor: "middle" },
  ],
};

type LogItem = { id: number; step: StepKey; text: string; tone: Tone };

const toneColor = (t: Tone | undefined) =>
  t === "warn" ? "var(--pacers-warn)" : t === "good" ? "var(--accent)" : "var(--accent)";

function useNarrow() {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const update = () => setNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return narrow;
}

export function PacersFlow() {
  const narrow = useNarrow();
  const L = narrow ? TALL : WIDE;

  const rootRef = useRef<HTMLDivElement>(null);
  const pathRefs = useRef<Partial<Record<EdgeKey, SVGPathElement | null>>>({});
  const frame = useRef<number | null>(null);
  const clock = useRef({ beat: 0, start: 0, elapsed: 0 });

  const [playing, setPlaying] = useState(false);
  const [beat, setBeat] = useState(0);
  const [t, setT] = useState(0);
  const [log, setLog] = useState<LogItem[]>([]);
  const [artifacts, setArtifacts] = useState<{ step: StepKey; label: string }[]>([]);
  const [visited, setVisited] = useState<Set<EdgeKey>>(new Set());
  const [loops, setLoops] = useState({ plan: 0, fix: 0 });
  const [done, setDone] = useState(false);
  const [reduced, setReduced] = useState(false);
  const logId = useRef(0);

  const current = BEATS[beat];

  /* Entering a beat: log it, collect artifacts, count loops. */
  const enterBeat = useCallback((i: number) => {
    const b = BEATS[i];
    if (!b) return;
    if (b.kind === "dwell") {
      logId.current += 1;
      const item: LogItem = { id: logId.current, step: b.step, text: b.log, tone: b.tone ?? "neutral" };
      setLog((l) => [item, ...l].slice(0, 4));
      if (b.artifact) setArtifacts((a) => [...a, { step: b.step, label: b.artifact! }]);
    } else {
      setVisited((v) => new Set(v).add(b.edge));
      if (b.edge === "CA") setLoops((l) => ({ ...l, plan: l.plan + 1 }));
      if (b.edge === "RE") setLoops((l) => ({ ...l, fix: l.fix + 1 }));
    }
  }, []);

  const reset = useCallback(() => {
    clock.current = { beat: 0, start: performance.now(), elapsed: 0 };
    setBeat(0);
    setT(0);
    setLog([]);
    setArtifacts([]);
    setVisited(new Set());
    setLoops({ plan: 0, fix: 0 });
    setDone(false);
    logId.current = 0;
    enterBeat(0);
  }, [enterBeat]);

  /* Animation loop. */
  useEffect(() => {
    if (!playing) return;
    clock.current.start = performance.now() - clock.current.elapsed;
    const tick = (now: number) => {
      const c = clock.current;
      const b = BEATS[c.beat];
      const elapsed = now - c.start;
      c.elapsed = elapsed;
      if (elapsed >= b.ms) {
        const next = c.beat + 1;
        if (next >= BEATS.length) {
          setT(1);
          setDone(true);
          setPlaying(false);
          // Rest on the shipped state, then run it again.
          window.setTimeout(() => {
            if (rootRef.current?.dataset.inview === "1") {
              reset();
              setPlaying(true);
            }
          }, 2600);
          return;
        }
        c.beat = next;
        c.start = now;
        c.elapsed = 0;
        setBeat(next);
        setT(0);
        enterBeat(next);
      } else {
        setT(Math.min(1, Math.max(0, elapsed / b.ms)));
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [playing, enterBeat, reset]);

  /* Start when scrolled into view; pause when it leaves. Respect reduced motion. */
  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(prefersReduced);
    if (prefersReduced) {
      // Show the finished run without motion.
      setBeat(BEATS.length - 1);
      setT(1);
      setDone(true);
      setVisited(new Set(Object.keys(WIDE.edges) as EdgeKey[]));
      setArtifacts(BEATS.flatMap((b) => (b.kind === "dwell" && b.artifact ? [{ step: b.step, label: b.artifact }] : [])));
      setLoops({ plan: 1, fix: 1 });
      setLog(
        BEATS.flatMap((b, i) =>
          b.kind === "dwell" ? [{ id: i, step: b.step, text: b.log, tone: b.tone ?? ("neutral" as Tone) }] : [],
        )
          .slice(-4)
          .reverse(),
      );
      return;
    }
    enterBeat(0);
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        el.dataset.inview = entry.isIntersecting ? "1" : "0";
        setPlaying(entry.isIntersecting);
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [enterBeat]);

  /* Where the ticket is right now. */
  const dot = useMemo(() => {
    if (!current) return null;
    if (current.kind === "dwell") {
      const n = L.nodes[current.step];
      return { x: n.x, y: n.y, moving: false, tone: current.tone };
    }
    const path = pathRefs.current[current.edge];
    if (!path) return null;
    const len = path.getTotalLength();
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const p = path.getPointAtLength(eased * len);
    return { x: p.x, y: p.y, moving: true, tone: current.tone };
    // L is a dependency so the dot re-reads paths after a layout switch.
  }, [current, t, L]);

  const trail = useMemo(() => {
    if (!current || current.kind !== "move") return [];
    const path = pathRefs.current[current.edge];
    if (!path) return [];
    const len = path.getTotalLength();
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    return [0.04, 0.08, 0.12, 0.16].map((back, i) => {
      const d = Math.max(0, eased - back) * len;
      const p = path.getPointAtLength(d);
      return { x: p.x, y: p.y, r: 5 - i, o: 0.45 - i * 0.1 };
    });
  }, [current, t, L]);

  const activeStep = current?.kind === "dwell" ? current.step : null;
  const activeEdge = current?.kind === "move" ? current.edge : null;
  const sliceCount = current?.kind === "dwell" && current.slices ? Math.min(4, Math.floor(t * 4) + 1) : null;
  const stepIndex = activeStep ? ORDER.indexOf(activeStep) : -1;

  function selectStep(k: StepKey) {
    window.dispatchEvent(new CustomEvent("pacers:select", { detail: ORDER.indexOf(k) }));
    document.getElementById("pacers-explorer")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  function togglePlay() {
    if (done) {
      reset();
      setPlaying(true);
      return;
    }
    setPlaying((p) => !p);
  }

  const bw = L.box.w;
  const bh = L.box.h;

  return (
    <div className="pacers-flow" ref={rootRef} data-inview="0">
      <div className="pacers-flow-top">
        <div className="pacers-flow-chips" aria-hidden="true">
          {ORDER.map((k, i) => (
            <span
              key={k}
              className={`pacers-flow-chip ${STEPS[k].who}${activeStep === k ? " on" : ""}${
                stepIndex > i || done ? " past" : ""
              }`}
            >
              {k}
            </span>
          ))}
        </div>
        <div className="pacers-flow-controls">
          <span className="pacers-flow-loops">
            plan revised <b>{loops.plan}×</b> · review fixes <b>{loops.fix}×</b>
          </span>
          <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : done ? "Replay" : "Play"}>
            {playing ? "❚❚" : done ? "↺" : "▶"}
          </button>
        </div>
      </div>

      <svg
        className="pacers-flow-svg"
        viewBox={`0 0 ${L.w} ${L.h}`}
        role="img"
        aria-label="A ticket moves through PACERS: you prime it, the planner plans, you check, the builder executes, the reviewer reviews, and you ship. A weak plan loops back to the planner; review findings loop back to the builder."
      >
        <defs>
          <filter id="pacers-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <marker id="pf-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--muted)" />
          </marker>
          <marker id="pf-arrow-on" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--accent)" />
          </marker>
          <marker id="pf-arrow-warn" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--pacers-warn)" />
          </marker>
        </defs>

        {/* Lanes */}
        <rect x={L.lanes.you[0]} y={L.lanes.you[1]} width={L.lanes.you[2]} height={L.lanes.you[3]} rx="12" className="pacers-flow-lane you" />
        <rect x={L.lanes.ai[0]} y={L.lanes.ai[1]} width={L.lanes.ai[2]} height={L.lanes.ai[3]} rx="12" className="pacers-flow-lane ai" />
        <text x={L.laneLabels.you[0]} y={L.laneLabels.you[1]} textAnchor={L.laneLabels.you[2]} className="pacers-flow-lanelabel you">
          YOU
        </text>
        <text x={L.laneLabels.ai[0]} y={L.laneLabels.ai[1]} textAnchor={L.laneLabels.ai[2]} className="pacers-flow-lanelabel ai">
          AI ASSISTANT
        </text>

        {/* Connectors */}
        {(Object.keys(L.edges) as EdgeKey[]).map((k) => {
          const on = activeEdge === k;
          const warn = on && current?.kind === "move" && current.tone === "warn";
          const seen = visited.has(k);
          return (
            <path
              key={k}
              ref={(el) => {
                pathRefs.current[k] = el;
              }}
              d={L.edges[k]}
              fill="none"
              className={`pacers-flow-edge${on ? " on" : ""}${warn ? " warn" : ""}${seen && !on ? " seen" : ""}`}
              markerEnd={on ? (warn ? "url(#pf-arrow-warn)" : "url(#pf-arrow-on)") : "url(#pf-arrow)"}
            />
          );
        })}
        {L.edgeLabels.map((l) => (
          <text
            key={l.edge}
            x={l.x}
            y={l.y}
            textAnchor={l.anchor ?? "middle"}
            className={`pacers-flow-edgelabel${activeEdge === l.edge ? " on" : ""}${
              activeEdge === l.edge && current?.kind === "move" && current.tone === "warn" ? " warn" : ""
            }`}
          >
            {l.text}
          </text>
        ))}

        {/* Steps */}
        {ORDER.map((k) => {
          const s = STEPS[k];
          const n = L.nodes[k];
          const on = activeStep === k;
          const tone = on && current?.kind === "dwell" ? current.tone : undefined;
          const latest = artifacts.filter((a) => a.step === k).at(-1);
          return (
            <g
              key={k}
              className={`pacers-flow-node ${s.who}${on ? " on" : ""}${tone ? ` ${tone}` : ""}`}
              role="button"
              tabIndex={0}
              aria-label={`${k}: ${s.name}, ${s.role}. Open this step below.`}
              onClick={() => selectStep(k)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  selectStep(k);
                }
              }}
            >
              {on && (
                <rect
                  className="pacers-flow-halo"
                  x={n.x - bw / 2}
                  y={n.y - bh / 2}
                  width={bw}
                  height={bh}
                  rx="12"
                  style={{ stroke: toneColor(tone) }}
                />
              )}
              <rect className="pacers-flow-box" x={n.x - bw / 2} y={n.y - bh / 2} width={bw} height={bh} rx="12" />
              {on && current?.kind === "dwell" && (
                <rect
                  className="pacers-flow-progress"
                  x={n.x - bw / 2 + 10}
                  y={n.y + bh / 2 - 7}
                  width={Math.max(0, (bw - 20) * t)}
                  height="3"
                  rx="1.5"
                  style={{ fill: toneColor(tone) }}
                />
              )}
              <text x={n.x - bw / 2 + 14} y={n.y - 3} className="pacers-flow-name">
                <tspan className="pacers-flow-icon">{s.icon}</tspan> {k} · {s.name}
              </text>
              <text x={n.x - bw / 2 + 14} y={n.y + 15} className="pacers-flow-role">
                {k === "E" && sliceCount ? `slice ${sliceCount} of 4` : s.role}
              </text>
              {latest && (
                <g className="pacers-flow-artifact" key={latest.label} transform={`translate(${n.x + bw / 2 + 10}, ${n.y - bh / 2})`}>
                  <rect x={-latest.label.length * 6.4 - 16} y={-9} width={latest.label.length * 6.4 + 16} height="18" rx="9" />
                  <text x={-8} y={4} textAnchor="end">
                    {latest.label}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* The ticket */}
        {trail.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={p.r} className="pacers-flow-trail" style={{ opacity: p.o, fill: toneColor(dot?.tone) }} />
        ))}
        {dot && dot.moving && (
          <circle cx={dot.x} cy={dot.y} r="7" className="pacers-flow-dot" filter="url(#pacers-glow)" style={{ fill: toneColor(dot.tone) }} />
        )}
        {done && (
          <g className="pacers-flow-shipped" transform={`translate(${L.nodes.S.x}, ${L.nodes.S.y})`}>
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx="12" className="ring" />
            <rect x={-bw / 2} y={-bh / 2} width={bw} height={bh} rx="12" className="ring r2" />
          </g>
        )}
      </svg>

      <ol className="pacers-flow-log" aria-live="polite">
        {log.map((item, i) => (
          <li key={item.id} className={`${item.tone}${i === 0 ? " latest" : ""}`}>
            <span className={`pacers-flow-who ${STEPS[item.step].who}`}>
              {STEPS[item.step].who === "you" ? "You" : "AI"} · {item.step}
            </span>
            <span>{item.text}</span>
          </li>
        ))}
        {log.length === 0 && <li className="neutral latest">Scroll here to watch a ticket go through.</li>}
      </ol>
    </div>
  );
}
