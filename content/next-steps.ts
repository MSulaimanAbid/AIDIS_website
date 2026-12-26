/**
 * @file The three "What happens next" steps after a visitor sends a brief.
 *
 * What it does: holds the step titles and texts in one place.
 *
 * Why it exists: the Contact page shows all three steps and the Thank-you page shows the
 * steps still ahead, so both read the same approved wording from here.
 */
export const nextSteps = [
  {
    title: "Send your brief",
    text: "One task your team runs and an example of the result you need.",
  },
  {
    title: "We reply by email",
    text: "With any questions, or a suggested scope for a small first version.",
  },
  {
    title: "Agree a paid pilot",
    text: "Fee, timeline, access requirements and exclusions are set before development begins.",
  },
] as const;
