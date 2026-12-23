// Sample props per template. `vs new` copies these into project.json; `vs selftest` renders them.
// Asset-free so they render anywhere. Replace text and timings for real work.
export const TEMPLATE_DEFAULTS: Record<string, { format: "9x16" | "16x9" | "1x1" | "4x5"; durationInSeconds: number; props: Record<string, unknown> }> = {
  Short: {
    format: "9x16",
    durationInSeconds: 12,
    props: {
      showProgress: true,
      cta: "emvyai.com",
      endLine: "Book a free AI assessment",
      scenes: [
        { kind: "hook", start: 0, end: 2.6, text: "Your inbox is *costing* you 9 hours a week" },
        { kind: "text", start: 2.6, end: 5.4, text: "AI drafts the reply. *You* hit send.", transition: "whip" },
        { kind: "stat", start: 5.4, end: 9.5, stat: { value: 9, suffix: " hrs", label: "back every week" }, transition: "mask-wipe" },
      ],
    },
  },
  KineticType: {
    format: "9x16",
    durationInSeconds: 9,
    props: {
      cta: "emvyai.com",
      lines: [
        { text: "Stop doing the *same job* twice", start: 0, end: 2.4 },
        { text: "Teach it *once*", start: 2.4, end: 4.4 },
        { text: "Let AI *repeat* it", start: 4.4, end: 6.8 },
      ],
    },
  },
  Explainer: {
    format: "16x9",
    durationInSeconds: 13,
    props: {
      title: "How an enquiry becomes a booked job",
      cta: "emvyai.com",
      steps: [
        { title: "Email lands", body: "Sorted by type in seconds", start: 2.4 },
        { title: "Reply drafted", body: "From your own templates", start: 4.2 },
        { title: "You approve", body: "One click, your call", start: 6.0 },
      ],
      stat: { start: 8.2, value: 74, suffix: "%", label: "less time on replies (example figure)" },
    },
  },
  Ad: {
    format: "9x16",
    durationInSeconds: 15,
    props: {
      hook: "Still typing every *quote* by hand?",
      problem: "Two hours a night. Every night.",
      proof: { text: "Quotes drafted from your price list", stat: { value: 2, suffix: " min", label: "per quote" } },
      cta: "emvyai.com",
    },
  },
  ProductDemo: {
    format: "16x9",
    durationInSeconds: 0, // set by `vs record`
    props: { title: "See it in action", subtitle: "A 30 second tour", cta: "emvyai.com", callouts: [], chapters: [] },
  },
  Walkthrough: {
    format: "16x9",
    durationInSeconds: 0,
    props: { title: "How to set it up", subtitle: "Step by step", cta: "emvyai.com", callouts: [], chapters: [] },
  },
  UGC: {
    format: "9x16",
    durationInSeconds: 0, // set by `vs ugc`
    props: { punchIn: 0.12, hook: "", pops: [], broll: [], grade: "natural", cta: "emvyai.com" },
  },
};
