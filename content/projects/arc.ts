import type { Project } from "./types";

// Source: github.com/Dongckim/CHI2027-Competition (README, docs/decisions, docs/validation)
// and the owner's pipeline notes (Dec 2026; production model = the 12/05 version).
export const arc: Project = {
  slug: "arc",
  summary: {
    eyebrow: "CHI 2027 Digital Experience Competition entry",
    title: "ARC: Academic Research Compass",
    tagline: "Turns 2,600+ CHI papers, posters and demos into a day you can actually walk.",
    role: "Engineering lead",
    team: "3-person team",
    duration: "Oct – Dec 2026 (submitted Dec 4, 2026)",
    links: {
      repo: "https://github.com/Dongckim/CHI2027-Competition",
      demo: "https://arc2027.com",
    },
    stack: {
      Frontend: ["React 19", "TypeScript", "Vite", "Tailwind v4", "three.js", "PWA service worker"],
      Search: ["BAAI/bge-m3 (teacher)", "Distilled query encoder, ~27 MB", "Web Worker", "Claude Opus 5.5 + Qwen3-14B + Qwen2.5-7B (build time only)"],
      Data: ["Node build scripts", "ajv JSON Schema", "Python + pdfplumber", "ROR (CC0)"],
      Server: ["Vercel functions", "VAPID Web Push"],
      Realtime: ["Soniox real-time STT + translation"],
    },
    stats: [
      { value: "2.2 GB → 27 MB", label: "Search model distilled to run inside the phone's browser" },
      { value: "15,484", label: "Quoted sentences checked word for word against their abstracts" },
      { value: "1,444", label: "Room pairs with a step-free wheelchair route" },
    ],
    video: "https://youtu.be/yqyV2Qx1Q6I",
    thumbnail: "/arc-emblem.jpg",
    media: [
      { src: "/arc-app-screens.webp", alt: "The shipped app: ask one question, see why each talk is there, find your research neighbourhood, share it by QR code" },
      {
        src: "/arc-figma-start.webp",
        alt: "Figma wireframes (v8): the first screen, the two guides and the question box",
        title: "Designed in Figma first",
        body: "Every screen was wireframed before it was built. A word or a full question both work, and a word opens a topic with suggested questions.",
      },
      {
        src: "/arc-figma-mixes.webp",
        alt: "Figma wireframes (v8): three of the four mixes",
        title: "One question, four mixes",
        body: "Talks are grouped by how they relate to your question. They shipped as Closest, In another setting, Another lens and Wildcard.",
      },
    ],
  },

  context: {
    lede: "Researchers come to CHI with a question, and the programme has 2,782 items in five days.",
    problem:
      "The programme is organised by session, so a keyword search misses papers that use other words, and a schedule app does not say what a talk found. " +
      "There were no user queries or relevance labels to learn from, and the question should never leave the phone.",
    myScope:
      "I designed the data pipeline and the on-device search, and built the React PWA, the planner and venue wayfinding. " +
      "Wonjune Lee trained and distilled the search model, and Eunbi Cho led design.",
  },

  architecture: {
    lede: "LLMs read the programme once at build time. On the phone, a small encoder and a vote among the nearest papers do the rest, so the question never leaves the device.",
    image: {
      description: "Build time, training, and what runs on the phone",
      components: [
        { label: "CHI Programme Feed", position: { x: 6, y: 50 } },
        { label: "1. Neighbourhoods", position: { x: 22, y: 20 } },
        { label: "2. Topic bundles", position: { x: 22, y: 50 } },
        { label: "3. Questions + quotes", position: { x: 22, y: 80 } },
        { label: "bge-m3 teacher", position: { x: 44, y: 35 } },
        { label: "Query encoder (~27 MB)", position: { x: 44, y: 70 } },
        { label: "Encode in a Web Worker", position: { x: 64, y: 50 } },
        { label: "Nearest papers", position: { x: 78, y: 25 } },
        { label: "Papers vote", position: { x: 78, y: 75 } },
        { label: "Four mixes", position: { x: 93, y: 50 } },
      ],
      connections: [
        { from: 0, to: 1 },
        { from: 0, to: 2 },
        { from: 0, to: 3 },
        { from: 3, to: 4, label: "question–paper pairs" },
        { from: 4, to: 5, label: "distil" },
        { from: 5, to: 6 },
        { from: 6, to: 7 },
        { from: 7, to: 8 },
        { from: 1, to: 8 },
        { from: 2, to: 8 },
        { from: 8, to: 9 },
      ],
      groups: [
        { label: "Build time", members: [1, 2, 3] },
        { label: "Training", members: [4, 5] },
        { label: "On the phone", members: [6, 7, 8, 9] },
      ],
    },
    caption:
      "LLMs (Claude Opus 5.5, Qwen3-14B, Qwen2.5-7B-Instruct) run only at build time. The question goes to a server only for the optional AI note, which Claude writes and does not store.",
    // Empty: every step matters here, so nothing is dimmed and the critical-path row is hidden.
    highlightedPath: [],
    steps: [
      {
        title: "Sort papers into neighbourhoods",
        body: "Each paper gets a research area from its session first, then its author keywords. An LLM decides only when the two disagree.",
      },
      {
        title: "Bundle papers by topic",
        body: "Papers are embedded and clustered with their nearest neighbours, and an LLM gives each bundle a name people can read.",
      },
      {
        title: "Write questions with evidence",
        body: "For each paper, the question it answers, with the sentence from its abstract that backs it. All 15,484 quotes were checked against the abstracts, so no AI-written sentence gets in.",
      },
      {
        title: "Answer on the phone",
        body: "bge-m3, fine-tuned on these question–paper pairs, is distilled into a ~27 MB query encoder. A Web Worker encodes the question, the nearest papers vote on its neighbourhood and bundle, and the talks split into four mixes: Closest, In another setting, Another lens and Wildcard.",
      },
    ],
  },

  decisions: {
    lede: "Each decision was settled with data from four years of CHI feeds and written up in the repo with the options that lost.",
    items: [
      {
        title: "Treat feed times as venue wall-clock time",
        problem:
          "The feed's epoch values are local time written as if they were UTC. Read as UTC, only 1.1% (CHI 2024) and 49.7% (CHI 2025) of sessions fall between 07:00 and 22:00 local.",
        options: ["Display the values as UTC", "Convert inside the app at runtime", "Convert once at build time (`wallToInstant`)"],
        decision: "Convert once at build time, so every screen and the planner share one correct instant.",
        result: "100% of sessions land in local daytime across 4 years of feeds.",
        tradeoff: "It is still an inference about the feed; written confirmation from CHI is pending.",
      },
      {
        title: "Resolve institutions through ROR at build time",
        problem: "2,131 raw affiliation strings, with typos, made author search by institution unreliable.",
        options: [
          "A hand-written abbreviation table (does not scale)",
          "Auto first-letter acronyms (46.9% correct, 241 collisions)",
          "Query ROR at runtime (would leak what users search for)",
          "Query ROR at build time and cache the result",
        ],
        decision: "Look up every affiliation in ROR during the build and ship the cached mapping with the app data.",
        result: "1,752 merged institutions, 85.2% linked, and 98.2% top-1 on 55 test queries.",
        tradeoff: "Companies are not linked, and the 98.2% is inflated because 8 aliases were added after seeing the test list.",
      },
      {
        title: "Measure distances from the official floorplan",
        problem: "The feed's venue maps are oblique drawings with no scale, so walking time between rooms was guesswork.",
        options: [
          "Hand-pin rooms on the feed drawings",
          "Fixed per-floor constants (4 and 7 minutes)",
          "Ask CCIB for CAD files",
          "Extract vectors from the official floorplan PDF",
        ],
        decision: "Extract the floorplan vectors with pdfplumber (0.4163 m per point) and add only human-written labels on top.",
        result: "Dimensions within 2.4%, hand-checked segments within 1 m (5 / 5), and the planner and directions use the same numbers.",
        tradeoff: "The data has no stairs, some corridors are estimated, and walking speeds are assumed rather than measured on site.",
        figures: [
          {
            src: "/arc-venue-strip.webp",
            alt: "From the official map to the app: the CHI feed's oblique P1 drawing, ARC's top-down venue graph in metres, and a talk page showing a 5 min walk",
          },
          {
            src: "/arc-venue-method.webp",
            alt: "How walking distance is computed: CCIB level P1 drawn from ARC's venue data, with the shortest route from Room 117 to Room 134 (141 m)",
          },
        ],
      },
    ],
  },

  measurement: {
    lede: "Distillation took the search model from 2,288 MB on a GPU server to about 27 MB in the phone's browser.",
    headline: { label: "Search model size", before: "2,288 MB", after: "~27 MB" },
    method: {
      network: "TODO: not applicable",
      samples: "TODO: not applicable",
      p50: "TODO: query latency p50 for the 12/05 model",
      p95: "TODO: query latency p95 for the 12/05 model",
    },
    before: [],
    after: [],
  },

  reliability: {
    lede: "The data build is deterministic and contract-checked, and nothing the AI writes reaches the screen without its source sentence.",
    bullets: [
      "**15,484 / 15,484** quoted sentences match their abstracts word for word; a card whose quote does not match is dropped at build time.",
      "**Deterministic builds**: 5 / 5 identical hashes from the same feed.",
      "**107 / 107 tests** pass with `node --test`, plus `contracts:check` 5 / 5.",
      "Headless Chrome checks for directions, entry, programme revisions, offline mode and Q&A.",
      "The app polls the programme version about once a minute while visible and diffs changes against your saved stops.",
    ],
    details: [
      "**Planner**: all 2,531 papers in 87 ms on an M2 laptop and 33.4 ms in iPhone Safari (iOS 26.6.1); hard cases 10 / 10",
      "**Venue**: route computation 0.14 ms; wheelchair routes for all 1,444 room pairs with 0 escalators; median walk 3 min, wheelchair 4 min",
      "**Captions**: first text 0.41 s median (p90 0.46 s) on a synthetic 25 s English clip; $0.12 per hour",
      "**Data**: 1,591 / 1,702 = 93.5% of CHI 2026 papers have a time and room",
    ],
  },

  limits: {
    lede: "The core works on the CHI 2026 programme; these gaps remain before CHI 2027.",
    items: [
      {
        today: "Search is evaluated on synthetic questions, not real ones.",
        atScale: "Re-evaluate on real questions from researchers who volunteer them in user studies.",
      },
      {
        today: "Walking times are assumed, not measured on site, and the venue graph has no stairs.",
        atScale: "Measure walks on site and rebuild the graph from the Pittsburgh 2027 floorplan.",
      },
      {
        today: "Search and 3D directions have not been checked on real phones, and Samsung Internet is untested.",
        atScale: "Run the same budgets on real devices, including Samsung Internet.",
      },
    ],
  },

  learnings: {
    lede: "TODO: one-sentence summary of what this project taught you.",
    items: ["TODO: learning 1", "TODO: learning 2"],
  },
};
