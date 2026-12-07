import type { Result } from "./types";

export type Seeker = {
  budget_max: number | null; gender: string | null; habits: Record<string, boolean>; move_in: string | null;
};

/**
 * A simple, explainable 0-100 score. Each rule adds points and a plain-language reason:
 * budget 35, gender fit 20, matching rules 20, move-in date 15, distance 10.
 */
export function matchScore(l: Result, s: Seeker | null): { score: number; reasons: string[] } | null {
  if (!s) return null;
  let score = 0;
  const reasons: string[] = [];

  if (s.budget_max == null) score += 15;
  else if (l.price_from <= s.budget_max) { score += 35; reasons.push("Budget fits"); }
  else if (l.price_from <= s.budget_max * 1.1) { score += 15; reasons.push("A little over budget"); }

  if (l.gender_pref === "any" || l.gender_pref === "mixed") { score += 20; reasons.push("Open to everyone"); }
  else if (s.gender && ((l.gender_pref === "women" && s.gender === "woman") || (l.gender_pref === "men" && s.gender === "man"))) { score += 20; reasons.push("Matches your gender preference"); }

  let rules = 0;
  if (l.rules.no_smoking && s.habits.non_smoker) { rules += 10; reasons.push("Both non-smokers"); }
  if (!l.rules.no_smoking && !s.habits.non_smoker) rules += 5;
  if (s.habits.has_pets && l.rules.pets_ok) { rules += 10; reasons.push("Pets welcome"); }
  if (!s.habits.has_pets) rules += 5;
  if (l.rules.quiet_hours && s.habits.quiet) { rules += 5; reasons.push("Quiet hours match"); }
  score += Math.min(rules, 20);

  if (l.available_from) {
    const days = (new Date(l.available_from).getTime() - (s.move_in ? new Date(s.move_in).getTime() : Date.now())) / 864e5;
    if (days <= 14) { score += 15; reasons.push(s.move_in ? "Available by your move-in date" : "Available soon"); }
    else if (days <= 30) score += 7;
  } else score += 8;

  if (l.distance_km != null) {
    if (l.distance_km <= 2) { score += 10; reasons.push("Very close"); }
    else if (l.distance_km <= 5) { score += 6; reasons.push("Close by"); }
  } else score += 5;

  return { score: Math.min(100, Math.round(score)), reasons };
}
