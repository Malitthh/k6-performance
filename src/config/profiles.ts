import type { Options, Scenario } from 'k6/options';
import { MAX_VUS, type Settings } from './settings.ts';

type Scenarios = NonNullable<Options['scenarios']>;

/** Normal traffic of our imagined product, in journeys per second. See docs/TEST-STRATEGY.md. */
const NORMAL_RATE = 1;

/** One journey takes about 4 seconds, mostly reading. Two seconds are added for slow answers. */
const JOURNEY_SECONDS = 6;

/**
 * Customers arrive at a fixed rate, also when the site gets slow, as in real life (an "open" workload).
 * Users needed = arrivals per second x seconds per journey (Little's law).
 */
const arrivals = (rate: number) => ({
  timeUnit: '1s',
  preAllocatedVUs: Math.min(rate * JOURNEY_SECONDS, MAX_VUS),
  maxVUs: MAX_VUS
});

const steady = (rate: number, duration: string, startTime = '0s'): Scenario => ({
  ...arrivals(rate),
  executor: 'constant-arrival-rate',
  rate,
  duration,
  startTime
});

/** One user, a few times: does it work at all? */
export const smokeProfile = (): Scenarios => ({
  journeys: { executor: 'per-vu-iterations', vus: 1, iterations: 3, maxDuration: '2m' },
  access: { executor: 'per-vu-iterations', vus: 1, iterations: 1, exec: 'access' }
});

/** Up to the expected traffic and stay there: do we keep our promises on a normal day? */
export const loadProfile = ({ peakRate = 2, hold = '40s' }: Settings): Scenarios => ({
  load: {
    ...arrivals(peakRate),
    executor: 'ramping-arrival-rate',
    startRate: NORMAL_RATE,
    stages: [
      { target: peakRate, duration: '10s' },
      { target: peakRate, duration: hold },
      { target: 0, duration: '5s' }
    ]
  }
});

/** Step by step past the expected traffic: where does it start to hurt, and how does it fail? */
export const stressProfile = ({ peakRate = 4, hold = '15s' }: Settings): Scenarios => ({
  stress: {
    ...arrivals(peakRate),
    executor: 'ramping-arrival-rate',
    startRate: NORMAL_RATE,
    stages: Array.from({ length: peakRate }, (_, step) => step + 1).flatMap((target) => [
      { target, duration: '0s' },
      { target, duration: hold }
    ])
  }
});

/** A sudden crowd, then normal again: do we survive it, and do we recover? */
export const spikeProfile = ({ peakRate = 4, hold = '15s' }: Settings): Scenarios => ({
  before: steady(NORMAL_RATE, '15s'),
  spike: steady(peakRate, hold, '15s'),
  recovery: steady(NORMAL_RATE, '20s', `${15 + toSeconds(hold)}s`)
});

/** Normal traffic for a long time: does it get slower, as with a memory leak? The two halves are compared. */
export const soakProfile = ({ peakRate = NORMAL_RATE, hold = '10m' }: Settings): Scenarios => {
  const half = Math.ceil(toSeconds(hold) / 2);
  return { first_half: steady(peakRate, `${half}s`), second_half: steady(peakRate, `${half}s`, `${half}s`) };
};

function toSeconds(duration: string): number {
  return parseInt(duration, 10) * (duration.endsWith('m') ? 60 : 1);
}
