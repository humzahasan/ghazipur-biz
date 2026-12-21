"use client";

import "./pacers.css";

import { useEffect, useRef, useState } from "react";
import { steps, type StepView } from "./steps";

type Mode = "workflow" | "dashboard";

const BOX_W = 124;
const BOX_H = 52;

// Connectors between steps. `to` is the index of the step the arrow points at;
// `main` marks the happy path, which lights up when its target is selected.
const edges = [
  { d: "M86 146V240H138", to: 1, main: true },
  { d: "M262 240H314V146", to: 2, main: true },
  { d: "M376 120H428V214", to: 3, main: true },
  { d: "M252 120H200V214", to: 1, main: false },
  { d: "M490 240H528", to: 4, main: true },
  { d: "M590 266V290H428V266", to: 3, main: false },
  { d: "M590 214V146", to: 5, main: true },
];

export function PacersExplorer() {
  const [mode, setMode] = useState<Mode>("workflow");
  const [current, setCurrent] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const step = steps[current];
  const view: StepView = step[mode];

  useEffect(() => {
    if (!playing) return;
    timer.current = setInterval(() => {
      setCurrent((i) => {
        if (i >= steps.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, 4000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [playing]);

  function select(i: number) {
    setPlaying(false);
    setCurrent(Math.max(0, Math.min(steps.length - 1, i)));
    setCopied(false);
  }

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    setCurrent(0);
    setPlaying(true);
  }

  async function copyPrompt(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  }

  const checkKey = (j: number) => `${mode}-${current}-${j}`;
  const allChecked = view.checks?.every((_, j) => checked[checkKey(j)]) ?? false;

  return (
    <section
      className="pacers"
      aria-label="PACERS explorer"
      onKeyDown={(e) => {
        const t = (e.target as HTMLElement).tagName;
        if (t === "INPUT" || t === "TEXTAREA") return;
        if (e.key === "ArrowRight") select(current + 1);
        if (e.key === "ArrowLeft") select(current - 1);
      }}
    >
      <div className="pacers-head">
        <div className="pacers-seg" role="group" aria-label="Content">
          <button type="button" aria-pressed={mode === "workflow"} onClick={() => setMode("workflow")}>
            The workflow
          </button>
          <button type="button" aria-pressed={mode === "dashboard"} onClick={() => setMode("dashboard")}>
            Example: dashboard
          </button>
        </div>
        <button type="button" className={playing ? "pacers-play on" : "pacers-play"} onClick={togglePlay}>
          {playing ? "❚❚ Pause" : "▶ Walk me through"}
        </button>
      </div>

      <div className="pacers-tabs" role="tablist" aria-label="Steps">
        {steps.map((s, i) => (
          <button
            key={s.key}
            type="button"
            role="tab"
            aria-selected={i === current}
            className={`pacers-tab ${s.who}`}
            onClick={() => select(i)}
          >
            <b>{s.key}</b>
            <small>{s.name}</small>
          </button>
        ))}
      </div>

      <div className="pacers-progress" aria-hidden="true">
        <span style={{ width: `${((current + 1) / steps.length) * 100}%` }} />
      </div>

      <svg
        className="pacers-diagram"
        viewBox="0 0 760 340"
        role="img"
        aria-label="Swimlane: you do Prime, Check and Ship; the AI does Architect, Execute and Review"
      >
        <defs>
          <marker id="pacers-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--muted)" />
          </marker>
          <marker id="pacers-arrow-live" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--accent)" />
          </marker>
        </defs>
        <text x="24" y="32" fontSize="15" fontWeight="600" fill="var(--text)">
          You prep and approve. The AI plans, builds and reviews.
        </text>
        <rect x="16" y="56" width="728" height="112" rx="10" fill="none" stroke="var(--border)" />
        <rect x="16" y="184" width="728" height="132" rx="10" fill="var(--surface-2)" stroke="var(--border)" />
        <text x="728" y="78" textAnchor="end" fontSize="12" fontWeight="600" fill="var(--accent)" fontFamily="var(--font-mono)">
          YOU
        </text>
        <text x="728" y="206" textAnchor="end" fontSize="12" fontWeight="600" fill="var(--muted)" fontFamily="var(--font-mono)">
          AI ASSISTANT
        </text>
        <g fill="none" strokeWidth="1.25">
          {edges.map((e) => {
            const live = e.to === current && e.main;
            return (
              <path
                key={e.d}
                d={e.d}
                className={live ? "pacers-edge live" : "pacers-edge"}
                stroke={live ? "var(--accent)" : "var(--muted)"}
                strokeWidth={live ? 2 : 1.25}
                markerEnd={live ? "url(#pacers-arrow-live)" : "url(#pacers-arrow)"}
              />
            );
          })}
        </g>
        <g fontSize="12" fill="var(--muted)">
          <text x="200" y="110" textAnchor="middle">no, revise</text>
          <text x="402" y="110" textAnchor="middle">yes</text>
          <text x="600" y="186">no issues</text>
          <text x="509" y="308" textAnchor="middle">fix issues</text>
        </g>
        {steps.map((s, i) => {
          const sel = i === current;
          const mine = s.who === "you";
          return (
            <g
              key={s.key}
              className="pacers-node"
              tabIndex={0}
              role="button"
              aria-label={`${s.key}: ${s.name}`}
              onClick={() => select(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select(i);
                }
              }}
            >
              {sel && (
                <rect
                  className="pacers-pulse"
                  x={s.x - BOX_W / 2}
                  y={s.y - BOX_H / 2}
                  width={BOX_W}
                  height={BOX_H}
                  rx="9"
                  fill="none"
                  stroke="var(--accent)"
                />
              )}
              <rect
                x={s.x - BOX_W / 2}
                y={s.y - BOX_H / 2}
                width={BOX_W}
                height={BOX_H}
                rx="9"
                fill={mine ? "var(--accent-soft)" : "var(--surface)"}
                stroke={mine || sel ? "var(--accent)" : "var(--muted)"}
                strokeWidth={sel ? 3 : 1.25}
              />
              <text x={s.x} y={s.y - 4} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--text)">
                {s.key}: {s.name}
              </text>
              <text x={s.x} y={s.y + 14} textAnchor="middle" fontSize="11.5" fill="var(--muted)">
                {s.sub}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="pacers-panel" role="tabpanel" aria-live="polite" key={`${mode}-${current}`}>
        <span className={`pacers-badge ${step.who}`}>
          {step.who === "you" ? "You" : "AI assistant"} · {step.key}
        </span>
        <h3>{view.title}</h3>
        <p>{view.what}</p>
        <div className="pacers-io">
          <div>
            <span>In</span>
            {view.input}
          </div>
          <div>
            <span>Out</span>
            {view.output}
          </div>
        </div>
        {view.list && (
          <ul>
            {view.list.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}
        {view.ordered && (
          <ol>
            {view.ordered.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ol>
        )}
        {view.checks && (
          <>
            <ul className="pacers-checks">
              {view.checks.map((x, j) => (
                <li key={x}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!checked[checkKey(j)]}
                      onChange={(e) => setChecked((c) => ({ ...c, [checkKey(j)]: e.target.checked }))}
                    />
                    <span>{x}</span>
                  </label>
                </li>
              ))}
            </ul>
            {allChecked && <p className="pacers-approved">Plan approved. Hand it to the builder.</p>}
          </>
        )}
        {view.prompt && (
          <div className="pacers-prompt">
            <button type="button" onClick={() => copyPrompt(view.prompt!)}>
              {copied ? "Copied" : "Copy"}
            </button>
            <pre>
              <code>{view.prompt}</code>
            </pre>
          </div>
        )}
        <div className="pacers-nav">
          <button type="button" disabled={current === 0} onClick={() => select(current - 1)}>
            ← Previous
          </button>
          <button type="button" disabled={current === steps.length - 1} onClick={() => select(current + 1)}>
            Next →
          </button>
        </div>
      </div>
    </section>
  );
}
