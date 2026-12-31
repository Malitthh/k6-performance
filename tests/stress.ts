import type { Options } from 'k6/options';
import { UNDER_PRESSURE } from '../src/config/goals.ts';
import { stressProfile } from '../src/config/profiles.ts';
import { settings } from '../src/journeys/run.ts';
import { writeSummary } from '../src/report/summary.ts';

/** R4: past the normal load the product gets slower, but it does not break. */
export const options: Options = {
  scenarios: stressProfile(settings),
  thresholds: { ...UNDER_PRESSURE }
};

export { setup, journey as default } from '../src/journeys/run.ts';
export const handleSummary = writeSummary('stress');
