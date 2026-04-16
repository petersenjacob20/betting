export const toPct = (value: number) => `${(value * 100).toFixed(2)}%`;

export const americanOddsToImpliedProbability = (odds: number) => {
  if (odds < 0) {
    return Math.abs(odds) / (Math.abs(odds) + 100);
  }
  return 100 / (odds + 100);
};

export const chunkArray = <T>(input: T[], size: number): T[][] => {
  const chunks: T[][] = [];
  for (let i = 0; i < input.length; i += size) {
    chunks.push(input.slice(i, i + size));
  }
  return chunks;
};

export const safeNumber = (value: unknown, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

export const sleep = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));
