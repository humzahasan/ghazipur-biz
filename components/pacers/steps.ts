// Content for the PACERS explorer on /writing/pacers.
// Each step has a generic version ("workflow") and a worked example ("dashboard").

export type Who = "you" | "ai";

export type StepView = {
  title: string;
  what: string;
  input: string;
  output: string;
  list?: string[];
  ordered?: string[];
  checks?: string[];
  prompt?: string;
};

export type Step = {
  key: string;
  name: string;
  who: Who;
  sub: string;
  x: number;
  y: number;
  workflow: StepView;
  dashboard: StepView;
};

export const steps: Step[] = [
  {
    key: "P",
    name: "Prime",
    who: "you",
    sub: "goal + guardrails",
    x: 86,
    y: 120,
    workflow: {
      title: "Prime the goal and the guardrails",
      what: "Give the AI what it can't find on its own. Agentic tools like Claude Code or Codex will search the repo themselves, so skip the where. Every tool still needs the what and the what not.",
      input: "The ticket, error or idea",
      output: "A short task brief",
      list: [
        "What's wrong, or what's wanted?",
        "How will we know it's done?",
        "What must not change?",
        "Where should it look first? (optional on agentic tools; attach files on Copilot)",
      ],
      prompt:
        "Before planning, ask me up to five questions about anything\nthe ticket doesn't answer: scope, what done looks like,\nwhat must not change, and which existing code to follow.\nDon't write a plan or any code yet.",
    },
    dashboard: {
      title: "Prime: dashboard",
      what: "Feature: a dashboard with filters on top, a sortable table below, and a search box per column. Data comes from an API through Redux Saga. The code is easy for the AI to find. The intent isn't.",
      input: "Dashboard ticket",
      output: "Four-line task brief",
      list: [
        "Wanted: filters, a sortable table and per-column search on the dashboard",
        "Done when: filters and search hit the API, sort survives a filter change, empty and error states show",
        "Don't touch: the shared Table component and the existing reports API",
        "Follow: the reports page for saga and slice patterns",
      ],
    },
  },
  {
    key: "A",
    name: "Architect",
    who: "ai",
    sub: "planner",
    x: 200,
    y: 240,
    workflow: {
      title: "Architect the plan",
      what: "The planner reads everything and writes a plan. No code. Say that explicitly or it will start editing.",
      input: "Context pack",
      output: "A written plan",
      prompt:
        "You are the planner. Read the attached files and the ticket.\nPlan this feature. Do NOT write or edit code.\nGive me:\n1. State shape (Redux vs local)\n2. Actions and sagas\n3. When API calls fire, plus loading and errors\n4. Components, new and reused\n5. Files touched, one line each\n6. Open questions\nFollow the patterns in <similar page>.",
    },
    dashboard: {
      title: "Architect: dashboard",
      what: "Same planner prompt, with the questions that matter for this feature spelled out.",
      input: "Dashboard context pack",
      output: "Plan for filters, table, search",
      prompt:
        "You are the planner. Read the attached files and the ticket.\nPlan the dashboard. Do NOT write code.\nCover:\n- Filter, sort and column-search state in Redux\n- A fetchRows action and saga (takeLatest?)\n- Sorting and search: server side or client side?\n- Debounce on column search\n- Components: FilterBar, DataTable, ColumnSearch\n- Files touched and open questions\nFollow the patterns in the attached reports page.",
    },
  },
  {
    key: "C",
    name: "Check",
    who: "you",
    sub: "read the plan",
    x: 314,
    y: 120,
    workflow: {
      title: "Check the plan",
      what: "The cheapest place to catch a mistake. Tick each item once you are happy. If anything fails, send the plan back. Still no code.",
      input: "The plan",
      output: "An approved plan",
      checks: [
        "State shape matches how the rest of the app does it",
        "Saga flow is sane: takeLatest vs takeEvery, no duplicate calls",
        "No new pattern where an existing one would do",
        "Every open question has an answer",
      ],
    },
    dashboard: {
      title: "Check: dashboard",
      what: "The questions that usually bite on a feature like this.",
      input: "Dashboard plan",
      output: "Approved plan",
      checks: [
        "Server vs client sorting confirmed with the API team",
        "Rapid filter changes cancel stale requests",
        "Filter state lives only in Redux, not duplicated in components",
        "Loading, empty and error states are in the plan",
      ],
    },
  },
  {
    key: "E",
    name: "Execute",
    who: "ai",
    sub: "builder",
    x: 428,
    y: 240,
    workflow: {
      title: "Execute in slices",
      what: "The builder implements the approved plan one slice at a time. Run it after every slice before asking for the next one.",
      input: "Approved plan",
      output: "Working code, slice by slice",
      ordered: [
        "Data layer: slice, actions, selectors, saga, API",
        "Container wiring: dispatch and selectors",
        "UI pieces, one at a time",
        "Edge states: loading, empty, error",
      ],
      prompt:
        "You are the builder. Here is the approved plan.\nImplement ONLY step <n>: <slice>.\nDo not touch other files.\nTell me what you changed and how to test it.",
    },
    dashboard: {
      title: "Execute: dashboard",
      what: "Six slices, each one small enough to read in a minute.",
      input: "Approved dashboard plan",
      output: "Dashboard, built in 6 slices",
      ordered: [
        "Slice, actions, saga, API function",
        "Container dispatches on mount and on filter change",
        "FilterBar",
        "DataTable with sorting",
        "ColumnSearch with debounce",
        "Loading, empty and error states",
      ],
    },
  },
  {
    key: "R",
    name: "Review",
    who: "ai",
    sub: "reviewer",
    x: 590,
    y: 240,
    workflow: {
      title: "Review with fresh eyes",
      what: "Open a new chat. The AI that wrote the code believes its own plan and misses its own mistakes. Give the reviewer the diff, the ticket and your rules, never the planning chat.",
      input: "Full diff, ticket, team rules",
      output: "Ranked list of issues",
      prompt:
        "You are a strict senior reviewer. You did not write this code.\nReview this diff against the ticket and our rules.\nList bugs, missed edge cases (empty, error, slow API),\nperformance issues and pattern breaks.\nRank by severity. Do not rewrite the code.",
    },
    dashboard: {
      title: "Review: dashboard",
      what: "Point the reviewer at the risks specific to this feature.",
      input: "Dashboard diff",
      output: "Issues to fix",
      list: [
        "Race conditions between filter changes and column search",
        "Stale rows left on screen after a failed call",
        "Re-renders on every keystroke in search",
        "Sort state lost when filters change",
      ],
    },
  },
  {
    key: "S",
    name: "Ship",
    who: "you",
    sub: "final read, PR",
    x: 590,
    y: 120,
    workflow: {
      title: "Ship it yourself",
      what: "The AI never merges. You decide which review comments matter, run it once more and raise the PR.",
      input: "Reviewed code",
      output: "A PR you can defend",
      list: [
        "Read the final diff end to end",
        "Decide which review findings to fix and which to skip",
        "Run it locally, including the unhappy paths",
        "Raise the PR and link the plan in the description",
      ],
    },
    dashboard: {
      title: "Ship: dashboard",
      what: "The last pass before teammates see it.",
      input: "Reviewed dashboard",
      output: "PR raised",
      list: [
        "Throttle the network and watch loading states",
        "Clear all filters and try an empty result",
        "Paste the approved plan into the PR description",
      ],
    },
  },
];

export const extraAgents = [
  {
    id: "lib",
    pain: "The feature uses a library or API I don't know",
    agent: "Add a researcher.",
    detail: "Before Architect, it reads the library docs and hands the planner a one-page brief. Drop it once you know the library.",
  },
  {
    id: "bugs",
    pain: "Bugs keep slipping past review",
    agent: "Add a tester.",
    detail: "After each Execute slice, it writes and runs unit tests and reports failures before Review.",
  },
  {
    id: "ai",
    pain: "I'm shipping an AI feature, like a chatbot or prompt",
    agent: "Add an eval runner.",
    detail: "It runs a fixed set of test inputs and scores the outputs after every change, so prompt tweaks don't quietly break old cases.",
  },
  {
    id: "ui",
    pain: "Layouts keep breaking across screen sizes",
    agent: "Add a UI checker.",
    detail: "It compares screenshots at a few breakpoints against the design and flags drift.",
  },
  {
    id: "none",
    pain: "Honestly, things are fine",
    agent: "Add nothing.",
    detail: "Three roles are enough. More agents means more handoffs and more lost context.",
  },
];
