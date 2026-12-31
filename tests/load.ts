import type { Options } from 'k6/options';
import { FAST_ENOUGH, RIGHT_ANSWERS } from '../src/config/goals.ts';
import { loadProfile } from '../src/config/profiles.ts';
import { settings } from '../src/journeys/run.ts';
import { writeSummary } from '../src/report/summary.ts';

/** R3: on a normal busy day customers get the right pizza in time. */
export const options: Options = {
  scenarios: loadProfile(settings),
  thresholds: { ...RIGHT_ANSWERS, ...FAST_ENOUGH }
};

export { setup, journey as default } from '../src/journeys/run.ts';
export const handleSummary = writeSummary('load');
