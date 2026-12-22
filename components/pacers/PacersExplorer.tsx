"use client";

import "./pacers.css";

import { useEffect, useRef, useState } from "react";
import { steps, type StepView } from "./steps";

type Mode = "workflow" | "dashboard";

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

  useEffect(() => {
    const onSelect = (e: Event) => {
      const i = (e as CustomEvent<number>).detail;
      if (typeof i === "number") select(i);
    };
    window.addEventListener("pacers:select", onSelect);
    return () => window.removeEventListener("pacers:select", onSelect);
  });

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
      id="pacers-explorer"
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
