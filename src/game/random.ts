export type RandomSource = () => number;

export function randomIndex(maxExclusive: number, random: RandomSource): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new Error("maxExclusive must be a positive integer.");
  }
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new Error("Random source must return a finite value in [0, 1).");
  }
  return Math.floor(value * maxExclusive);
}

export function shuffle<T>(values: readonly T[], random: RandomSource): T[] {
  const copy = [...values];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, random);
    const current = copy[index];
    const swap = copy[swapIndex];
    if (current === undefined || swap === undefined) {
      throw new Error("Shuffle invariant failed.");
    }
    copy[index] = swap;
    copy[swapIndex] = current;
  }
  return copy;
}
