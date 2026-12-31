import type { Options } from 'k6/options';
import { RIGHT_ANSWERS } from '../src/config/goals.ts';
import { smokeProfile } from '../src/config/profiles.ts';
import { accessRules } from '../src/journeys/access-rules.ts';
import { settings } from '../src/journeys/run.ts';
import { writeSummary } from '../src/report/summary.ts';

/** R1, R2: every part works and gives the right answer. Too few calls to say anything about speed. */
export const options: Options = {
  scenarios: smokeProfile(),
  thresholds: { ...RIGHT_ANSWERS }
};

export { setup, journey as default } from '../src/journeys/run.ts';
export const access = () => accessRules(settings.baseUrl);
export const handleSummary = writeSummary('smoke');
