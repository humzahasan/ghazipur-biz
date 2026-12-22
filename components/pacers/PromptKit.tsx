"use client";

import "./pacers.css";

import { useMemo, useState } from "react";

type Role = "prime" | "plan" | "build" | "review";

const roles: { id: Role; label: string; step: string }[] = [
  { id: "prime", label: "Primer", step: "P · Prime" },
  { id: "plan", label: "Planner", step: "A · Architect" },
  { id: "build", label: "Builder", step: "E · Execute" },
  { id: "review", label: "Reviewer", step: "R · Review" },
];

function fill(value: string, fallback: string) {
  return value.trim() || fallback;
}

export function PromptKit() {
  const [feature, setFeature] = useState("");
  const [pattern, setPattern] = useState("");
  const [stack, setStack] = useState("React, TypeScript, Redux Saga");
  const [done, setDone] = useState("");
  const [avoid, setAvoid] = useState("");
  const [role, setRole] = useState<Role>("prime");
  const [copied, setCopied] = useState<string | null>(null);

  const prompts = useMemo(() => {
    const f = fill(feature, "<describe the feature>");
    const p = fill(pattern, "<a similar page that already works>");
    const s = fill(stack, "<your stack>");
    const d = fill(done, "<how we'll know it's done>");
    const a = fill(avoid, "<what must not change>");
    return {
      prime: [
        "I'm working on a " + s + " codebase.",
        "",
        "Task: " + f,
        "Done when: " + d,
        "Must not change: " + a,
        "Follow the patterns in: " + p,
        "",
        "Before planning, ask me up to five questions about anything",
        "this brief doesn't answer. Find the relevant files yourself.",
        "Don't write a plan or any code yet.",
      ].join("\n"),
      plan: [
        "You are the planner on a " + s + " codebase.",
        "Read the attached files and the ticket.",
        "",
        "Feature: " + f,
        "Done when: " + d,
        "Must not change: " + a,
        "",
        "Plan this feature. Do NOT write or edit any code.",
        "Give me:",
        "1. State shape: what goes in the store, what stays local",
        "2. Actions and side effects, with names and payloads",
        "3. When API calls fire, and how loading and errors are handled",
        "4. Components: new ones, reused ones, where they live",
        "5. Every file touched, with one line on the change",
        "6. Open questions the ticket does not answer",
        "",
        "Follow the patterns in " + p + ". Don't invent new ones.",
      ].join("\n"),
      build: [
        "You are the builder on a " + s + " codebase.",
        "Here is the approved plan for: " + f,
        "",
        "<paste the approved plan>",
        "",
        "Implement ONLY step <n>: <name of the slice>.",
        "Do not touch files outside this step.",
        "Match the patterns in " + p + ".",
        "",
        "When you're done, tell me:",
        "- what you changed, file by file",
        "- how to test this slice by hand",
      ].join("\n"),
      review: [
        "You are a strict senior reviewer on a " + s + " codebase.",
        "You did not write this code and have not seen the plan.",
        "",
        "Feature: " + f,
        "",
        "Done when: " + d,
        "Must not change: " + a,
        "",
        "Review the attached diff against the ticket and our team rules.",
        "List, ranked by severity:",
        "- bugs",
        "- missed edge cases (empty data, errors, slow or failed API calls)",
        "- performance issues (extra renders, duplicate requests)",
        "- anything that breaks the patterns in " + p,
        "",
        "Do not rewrite the code. Point to file and line.",
      ].join("\n"),
    } satisfies Record<Role, string>;
  }, [feature, pattern, stack, done, avoid]);

  async function copy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(id);
      setTimeout(() => setCopied((c) => (c === id ? null : c)), 1600);
    } catch {
      setCopied(null);
    }
  }

  const all = roles.map((r) => `### ${r.label} (${r.step})\n\n${prompts[r.id]}`).join("\n\n");

  return (
    <section className="pacers-kit" aria-label="PACERS prompt kit">
      <div className="pacers-kit-fields">
        <label>
          <span>What are you building?</span>
          <input
            type="text"
            value={feature}
            placeholder="A dashboard with filters and a sortable table"
            onChange={(e) => setFeature(e.target.value)}
          />
        </label>
        <label>
          <span>Page to copy patterns from</span>
          <input
            type="text"
            value={pattern}
            placeholder="ReportsPage"
            onChange={(e) => setPattern(e.target.value)}
          />
        </label>
        <label>
          <span>Stack</span>
          <input type="text" value={stack} onChange={(e) => setStack(e.target.value)} />
        </label>
        <label className="wide">
          <span>Done when</span>
          <input
            type="text"
            value={done}
            placeholder="Filters and search hit the API; empty and error states show"
            onChange={(e) => setDone(e.target.value)}
          />
        </label>
        <label className="wide">
          <span>Must not change</span>
          <input
            type="text"
            value={avoid}
            placeholder="The shared Table component"
            onChange={(e) => setAvoid(e.target.value)}
          />
        </label>
      </div>

      <div className="pacers-kit-tabs" role="tablist" aria-label="Prompt">
        {roles.map((r) => (
          <button key={r.id} type="button" role="tab" aria-selected={role === r.id} onClick={() => setRole(r.id)}>
            <b>{r.label}</b>
            <small>{r.step}</small>
          </button>
        ))}
      </div>

      <div className="pacers-prompt pacers-kit-out" role="tabpanel">
        <button type="button" onClick={() => copy(role, prompts[role])}>
          {copied === role ? "Copied" : "Copy prompt"}
        </button>
        <pre>
          <code>{prompts[role]}</code>
        </pre>
      </div>

      <div className="pacers-kit-foot">
        <p>Run the reviewer in a new chat, so it hasn't seen the plan.</p>
        <button type="button" className="btn btn-primary" onClick={() => copy("all", all)}>
          {copied === "all" ? "Copied all four" : "Copy all four"}
        </button>
      </div>
    </section>
  );
}
