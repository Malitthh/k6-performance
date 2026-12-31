import type { Options } from 'k6/options';

type Goals = NonNullable<Options['thresholds']>;

/** What a user may expect, as numbers (SLOs). k6 fails the run when one is missed. Why: docs/TEST-STRATEGY.md. */
export const RIGHT_ANSWERS: Goals = {
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
  successful_journeys: ['rate>0.99']
};

export const FAST_ENOUGH: Goals = {
  time_to_pizza: ['p(95)<1500'],
  'http_req_duration{name:recommend}': ['p(95)<1000'],
  'http_req_duration{name:quotes}': ['p(95)<500'],
  'http_req_duration{name:tools}': ['p(95)<500']
};

// Past the normal load slower is allowed. Wrong or missing answers still are not.
export const UNDER_PRESSURE: Goals = {
  time_to_pizza: ['p(95)<4000'],
  http_req_failed: ['rate<0.05'],
  successful_journeys: ['rate>0.95']
};

/** The normal promise, for one part of a test only, such as the time after a spike. */
export function normalDuring(scenario: string): Goals {
  return {
    [`time_to_pizza{scenario:${scenario}}`]: ['p(95)<1500'],
    [`http_req_failed{scenario:${scenario}}`]: ['rate<0.01']
  };
}
