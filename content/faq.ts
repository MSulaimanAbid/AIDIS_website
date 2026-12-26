/**
 * @file Frequently asked questions, shown on the Contact page.
 *
 * What it does: holds each question and answer, with a note of where on the site its facts come
 * from (the `source` field is for review only and is never displayed).
 *
 * Why it exists: answers the common questions before a visitor writes a brief. Every answer
 * repeats facts the site already states; nothing here is new company information. Approved by the
 * founder on 26 Dec 2026 (pre-launch audit).
 */
import { site } from "@/lib/site";

/** One question and answer, plus where its facts come from. */
export type FaqItem = { question: string; answer: string; source: string };

export const faq: readonly FaqItem[] = [
  {
    question: `What does ${site.name} do?`,
    answer: `${site.name} is a technology studio based in ${site.location}. We offer AI development, custom software, web development, data analytics and automation for startups, online retailers and growing businesses.`,
    source: "lib/site.ts summary; /services page description",
  },
  {
    question: "How do we start working together?",
    answer:
      "With a paid pilot on one workflow. We define the result with a sample input and a test, agree the fee, timeline, access requirements and exclusions before development begins, then review the result with your team and hand over the files and operating instructions.",
    source: "Pilot steps (components/sections/HomeSections.tsx pilotSteps); contact hero",
  },
  {
    question: "What should I put in a brief?",
    answer:
      "One task your team runs and one example of the result you need. If you are not sure which service fits, choose the “Not sure yet” card.",
    source: "Contact hero sentences; content/next-steps.ts; Contact section intro",
  },
  {
    question: "How and when will you reply?",
    answer:
      "We reply by email, with any questions or a suggested scope for a small first version. Keep the reference you receive after sending a brief if you contact us about it.",
    source: "Contact footnote; content/next-steps.ts; brief confirmation text",
  },
  {
    question: "Are the projects on this site client work?",
    answer:
      "No. The interactive demos are prototypes that use fictional data and are not connected to real accounts, catalogues or stores.",
    source: "content/projects.ts evidence notes; demo frames labelled sample data",
  },
  {
    question: "Can I email you instead of using the form?",
    answer: `Yes. Write to ${site.email}.`,
    source: "lib/site.ts email; Contact page “Prefer email?”",
  },
];
