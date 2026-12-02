import type { ReviewEngine } from '@/lib/ndaReview';

interface TimingRange {
  low: number;
  high: number;
}

export interface ReviewTimingReference {
  warm: TimingRange;
  first: TimingRange;
}

export function timingReference(engine: ReviewEngine | undefined, characters: number | undefined): ReviewTimingReference | undefined {
  if (engine?.name !== 'model3' || engine.device !== 'cpu' || !characters) return undefined;
  // Bundled two-page NDA. Keep the range narrow because inference work
  // depends on token windows, and a character count is only a proxy.
  if (characters >= 800 && characters <= 1_500) {
    return { warm: { low: 1.5, high: 8 }, first: { low: 20, high: 40 } };
  }
  // Public Actuate/Open Text NDA. Use the measured warm check spread, and
  // allow for the startup cost observed on the cold Model 3 run.
  if (characters >= 11_500 && characters <= 15_500) {
    return { warm: { low: 30, high: 85 }, first: { low: 50, high: 125 } };
  }
  return undefined;
}

export function estimateReview(
  remaining: number,
  activeSeconds: number,
  successfulChecks: number,
  warmSamples: number[],
  reference?: ReviewTimingReference,
  coldFirstCheck = false,
) {
  const observed = successfulChecks >= 2 && warmSamples.length
    ? { low: Math.min(...warmSamples) * 0.85, high: Math.max(...warmSamples) * 1.25 }
    : undefined;
  const warm = observed ?? reference?.warm;
  const current = coldFirstCheck ? reference?.first : warm;
  if (!warm || !current) return null;
  if (activeSeconds > current.high) return 'This check is taking longer than expected';

  const low = Math.max(0, current.low - activeSeconds) + (remaining - 1) * warm.low;
  const high = Math.max(0, current.high - activeSeconds) + (remaining - 1) * warm.high;
  const quantum = high >= 300 ? 30 : high >= 60 ? 10 : 5;
  const roundedLow = Math.floor(low / quantum) * quantum;
  const roundedHigh = Math.max(roundedLow + quantum, Math.ceil(high / quantum) * quantum);
  return roundedLow
    ? `About ${formatReviewTime(roundedLow)}–${formatReviewTime(roundedHigh)} remaining`
    : `About ${formatReviewTime(roundedHigh)} or less remaining`;
}

function formatReviewTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (!minutes) return `${remainder} sec`;
  return remainder ? `${minutes} min ${remainder} sec` : `${minutes} min`;
}

export function elapsedReviewTime(milliseconds: number) {
  const seconds = Math.floor(milliseconds / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
