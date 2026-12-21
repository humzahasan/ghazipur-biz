"use client";

import "./pacers.css";

import { useState } from "react";
import { extraAgents } from "./steps";

export function AgentPicker() {
  const [picked, setPicked] = useState<string | null>(null);
  const answer = extraAgents.find((a) => a.id === picked);

  return (
    <div className="pacers-picker">
      <div className="pacers-picker-options" role="group" aria-label="Pick the pain you feel">
        {extraAgents.map((a) => (
          <button key={a.id} type="button" aria-pressed={picked === a.id} onClick={() => setPicked(a.id)}>
            {a.pain}
          </button>
        ))}
      </div>
      <p className="pacers-answer" aria-live="polite">
        {answer ? (
          <>
            <strong>{answer.agent}</strong> {answer.detail}
          </>
        ) : (
          "Pick a pain above."
        )}
      </p>
    </div>
  );
}
