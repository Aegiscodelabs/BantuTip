export const tiers = [
  { name: 'Brader', min: 0, amount: 0, color: '#e6e3d7' },
  { name: 'Homie', min: 5, amount: 50000, color: '#f1be8e' },
  { name: 'Bang Jago', min: 15, amount: 150000, color: '#a3cfd1' },
  { name: 'Bosku', min: 25, amount: 250000, color: '#ffd05a' },
  { name: 'Juragan', min: 40, amount: 500000, color: '#96cfaf' },
  { name: 'Sultan', min: 55, amount: 1000000, color: '#ace0d6' },
  { name: 'Sepuh', min: 70, amount: 2500000, color: '#b3c6a4' },
  { name: 'Final Boss', min: 85, amount: 5000000, color: '#ed997d' },
  { name: 'GOAT', min: 100, amount: 10000000, color: '#302b24' },
] as const;

export function tierFor(amount: number) {
  const index = tiers.reduce<number>(
    (best, tier, i) => (amount >= tier.amount ? i : best),
    0,
  );
  const current = tiers[index];
  const next = tiers[index + 1];
  const delta = Math.max(0, amount - current.amount);
  const progress = next ? delta / (next.amount - current.amount) : 1;
  const level =
    current.min +
    (next
      ? Math.floor(
          (delta * (next.min - current.min)) / (next.amount - current.amount),
        )
      : 0);
  return { level, index, current, next, progress };
}
