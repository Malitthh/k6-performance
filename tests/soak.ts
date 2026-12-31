import type { Options } from 'k6/options';
import { FAST_ENOUGH, RIGHT_ANSWERS, normalDuring } from '../src/config/goals.ts';
import { soakProfile } from '../src/config/profiles.ts';
import { settings } from '../src/journeys/run.ts';
import { writeSummary } from '../src/report/summary.ts';

/** R6: the product does not get slower with time. Compare the two halves in the result. */
export const options: Options = {
  scenarios: soakProfile(settings),
  thresholds: { ...RIGHT_ANSWERS, ...FAST_ENOUGH, ...normalDuring('first_half'), ...normalDuring('second_half') }
};

export { setup, journey as default } from '../src/journeys/run.ts';
export const handleSummary = writeSummary('soak');
