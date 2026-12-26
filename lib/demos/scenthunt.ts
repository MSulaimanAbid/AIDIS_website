/**
 * @file Logic and data for the ScentHunt demo (company profile): explicit,
 * explainable rules rank eight fictional blends.
 *
 * Why it exists: keeps the ranking rules pure and unit-tested, separate from the UI.
 *
 * Scoring:   scent family matches → +3   ·   occasion matches → +2
 * Budget:    blends above the price limit are ranked after every blend within it and can never be
 *            the top match.
 * Ties:      lower price first, then name A–Z.
 * Top match: the first blend within budget that scores above zero; otherwise there is none.
 */

export const families = ["Floral", "Woody", "Citrus", "Amber"] as const;
export const occasions = ["Everyday", "Office", "Evening", "Celebration"] as const;
export const priceLimits = [3000, 5000, 8000] as const;

export type Family = (typeof families)[number];
export type Occasion = (typeof occasions)[number];

/** One fictional fragrance blend (price in PKR). */
export type Blend = {
  name: string;
  family: Family;
  occasions: readonly Occasion[];
  price: number;
  notes: string;
};

export const sampleBlends: readonly Blend[] = [
  {
    name: "Morning Jasmine",
    family: "Floral",
    occasions: ["Everyday", "Office"],
    price: 2800,
    notes: "jasmine, pear, white musk",
  },
  {
    name: "Rose Courtyard",
    family: "Floral",
    occasions: ["Evening", "Celebration"],
    price: 6500,
    notes: "rose, saffron, amber",
  },
  {
    name: "Cedar Study",
    family: "Woody",
    occasions: ["Office", "Everyday"],
    price: 4200,
    notes: "cedar, vetiver, cardamom",
  },
  {
    name: "Oud Nights",
    family: "Woody",
    occasions: ["Evening", "Celebration"],
    price: 7800,
    notes: "oud, leather, smoked wood",
  },
  {
    name: "Lime Breeze",
    family: "Citrus",
    occasions: ["Everyday"],
    price: 2200,
    notes: "lime, mint, sea salt",
  },
  {
    name: "Bergamot Day",
    family: "Citrus",
    occasions: ["Office", "Everyday"],
    price: 3600,
    notes: "bergamot, neroli, tea",
  },
  {
    name: "Amber Lantern",
    family: "Amber",
    occasions: ["Evening"],
    price: 5400,
    notes: "amber, vanilla, clove",
  },
  {
    name: "Golden Hour",
    family: "Amber",
    occasions: ["Celebration", "Evening"],
    price: 4800,
    notes: "honey, tonka, sandalwood",
  },
];

/** What the visitor chose. */
export type Preferences = { family: Family; occasion: Occasion; maxPrice: number };

/** A blend with its score and the reasons behind it. */
export type RankedBlend = {
  blend: Blend;
  score: number;
  withinBudget: boolean;
  /** Plain-language rules that applied, in order. */
  reasons: string[];
};

/**
 * Scores and sorts blends by the rules in the file docstring.
 *
 * Input: `blends`; `prefs`, the visitor's choices.
 * Output: every blend with score, budget flag and reasons, best first.
 *
 * Why: transparent rules so the demo can explain exactly why a blend ranks where it does.
 */
export function rankBlends(blends: readonly Blend[], prefs: Preferences): RankedBlend[] {
  return blends
    .map((blend) => {
      const reasons: string[] = [];
      let score = 0;
      if (blend.family === prefs.family) {
        score += 3;
        reasons.push(`Matches your ${prefs.family.toLowerCase()} scent family (+3).`);
      }
      if (blend.occasions.includes(prefs.occasion)) {
        score += 2;
        reasons.push(`Suits ${prefs.occasion.toLowerCase()} wear (+2).`);
      }
      const withinBudget = blend.price <= prefs.maxPrice;
      reasons.push(
        withinBudget
          ? `Within your price limit.`
          : `Above your price limit, so it is ranked after every blend within it.`,
      );
      return { blend, score, withinBudget, reasons };
    })
    .sort(
      // Within budget first, then higher score, then cheaper, then name A–Z.
      (a, b) =>
        Number(b.withinBudget) - Number(a.withinBudget) ||
        b.score - a.score ||
        a.blend.price - b.blend.price ||
        a.blend.name.localeCompare(b.blend.name),
    );
}

/**
 * Picks the recommended blend.
 *
 * Input: `ranked`, the output of rankBlends.
 * Output: the first blend if it is within budget and scores above zero, otherwise null.
 *
 * Why: the demo should say "no match" rather than recommend something that fits nothing.
 */
export function topMatch(ranked: readonly RankedBlend[]): RankedBlend | null {
  const first = ranked[0];
  return first && first.withinBudget && first.score > 0 ? first : null;
}
