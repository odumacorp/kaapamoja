import type { Draft, Room } from "./types";

/**
 * Returns each person's share of the monthly rent, as amounts in KES.
 * Whatever the method, the shares always add up to the total (rounding is settled on the last share).
 */
export function computeShares(total: number, method: Draft["split"], rooms: Room[]): number[] {
  const n = rooms.length;
  if (n === 0 || total <= 0) return [];
  let weights: number[];
  switch (method) {
    case "equal": weights = rooms.map(() => 1); break;
    case "by_room": weights = rooms.map((r) => Math.max(r.weight, 0.1)); break;
    case "percent": weights = rooms.map((r) => Math.max(r.percent, 0)); break;
    case "fixed": {
      const fixed = rooms.map((r) => Math.max(r.fixed, 0));
      const sum = fixed.reduce((a, b) => a + b, 0);
      // Fixed amounts that do not match the total are scaled so the split still totals the rent.
      weights = sum > 0 ? fixed : rooms.map(() => 1);
      break;
    }
  }
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const shares = weights.map((w) => Math.round((total * w) / sum));
  shares[n - 1] += total - shares.reduce((a, b) => a + b, 0);
  return shares;
}

export const percentOf = (shares: number[]) => {
  const t = shares.reduce((a, b) => a + b, 0) || 1;
  return shares.map((s) => (s / t) * 100);
};

/** Makes sure there is one room entry per person, keeping what the host already typed. */
export function syncRooms(rooms: Room[], people: number, spotsOpen: number): Room[] {
  const out = rooms.slice(0, people);
  while (out.length < people) {
    out.push({ name: `Room ${out.length + 1}`, weight: 1, percent: Math.round(100 / people), fixed: 0, occupant: null, w: 3.5, d: 3.2 });
  }
  // The last `spotsOpen` rooms are the ones still available.
  return out.map((r, i) => ({ ...r, occupant: i >= people - spotsOpen ? null : r.occupant ?? "Current housemate" }));
}

/** Spreads percentages so they total exactly 100 after the host edits one. */
export function rebalancePercents(rooms: Room[], changed: number, value: number): Room[] {
  const v = Math.min(Math.max(Math.round(value), 0), 100);
  const others = rooms.filter((_, i) => i !== changed);
  const rest = 100 - v;
  const othersSum = others.reduce((a, r) => a + r.percent, 0);
  let given = 0;
  const out = rooms.map((r, i) => {
    if (i === changed) return { ...r, percent: v };
    const p = othersSum > 0 ? Math.round((r.percent / othersSum) * rest) : Math.round(rest / others.length);
    given += p;
    return { ...r, percent: p };
  });
  // Settle rounding on the last room that is not the one being edited.
  const last = out.map((_, i) => i).filter((i) => i !== changed).pop();
  if (last !== undefined) out[last].percent += rest - given;
  return out;
}
