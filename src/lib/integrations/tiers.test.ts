import { expect, it } from 'vitest';
import { tierFor, tiers } from './tiers';
it('uses cumulative support and caps levels at GOAT', () => {
  tiers.forEach(({ amount, min }, index) => {
    expect(tierFor(amount)).toMatchObject({ index, level: min });
    if (index)
      expect(tierFor(amount - 1)).toMatchObject({
        index: index - 1,
        level: min - 1,
      });
  });
  expect(
    [400000, 225000, 125000, 99999999].map((n) => tierFor(n).level),
  ).toEqual([34, 22, 12, 100]);
});
