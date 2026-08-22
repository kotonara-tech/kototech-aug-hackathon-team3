import type { Recommendation } from "./options";
import type { Scores } from "./score";

export type RecommendationBreakdown = {
  sell: number;
  rent: number;
  hold: number;
};

const KEYS: Recommendation[] = ["sell", "rent", "hold"];

function largestRemainder(values: number[], total: number): number[] {
  const floors = values.map((v) => Math.floor(v));
  let remainder = total - floors.reduce((sum, v) => sum + v, 0);

  const order = values
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);

  for (let i = 0; i < remainder; i += 1) {
    floors[order[i % order.length].index] += 1;
  }

  return floors;
}

export function buildRecommendationBreakdown(
  scores: Scores,
): RecommendationBreakdown {
  const base = KEYS.map((key) => scores[key]);
  const min = Math.min(...base);
  const shifted = base.map((value) => value - min + 1);
  const shiftedTotal = shifted.reduce((sum, value) => sum + value, 0);

  if (!Number.isFinite(shiftedTotal) || shiftedTotal <= 0) {
    return { sell: 34, rent: 33, hold: 33 };
  }

  const percentages = shifted.map((value) => (value / shiftedTotal) * 100);
  const rounded = largestRemainder(percentages, 100);

  return {
    sell: rounded[0],
    rent: rounded[1],
    hold: rounded[2],
  };
}
