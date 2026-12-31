import type { Options } from 'k6/options';
import { UNDER_PRESSURE, normalDuring } from '../src/config/goals.ts';
import { spikeProfile } from '../src/config/profiles.ts';
import { settings } from '../src/journeys/run.ts';
import { writeSummary } from '../src/report/summary.ts';

/** R5: a sudden crowd does not take the product down, and afterwards it is as fast as before. */
export const options: Options = {
  scenarios: spikeProfile(settings),
  thresholds: { ...UNDER_PRESSURE, ...normalDuring('recovery') }
};

export { setup, journey as default } from '../src/journeys/run.ts';
export const handleSummary = writeSummary('spike');
