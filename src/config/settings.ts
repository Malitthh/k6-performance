export interface Settings {
  baseUrl: string;
  username: string;
  password: string;
  /** Journeys per second at the busiest moment. Empty means: the default of the test. */
  peakRate?: number;
  /** How long the busiest moment lasts, such as "40s". Empty means: the default of the test. */
  hold?: string;
}

/** Load may only go to a site that allows it. Get permission from the owner before you add a host. */
const ALLOWED_HOSTS = ['quickpizza.grafana.com', 'localhost', '127.0.0.1'];

/** QuickPizza is a shared free site, so nobody can ask for more by accident. */
export const MAX_RATE = 4;
export const MAX_VUS = 20;

/** Reads the settings and stops before the first request when one of them is wrong. */
export function readSettings(env: Record<string, string | undefined>): Settings {
  const baseUrl = (env.BASE_URL || 'https://quickpizza.grafana.com').replace(/\/$/, '');
  // The whole address must match. Otherwise "https://allowed.com:x@other.com" would send the load to other.com.
  const host = /^https?:\/\/([a-z0-9.-]+)(:\d+)?$/.exec(baseUrl)?.[1] ?? '';
  if (!ALLOWED_HOSTS.includes(host)) {
    throw new Error(`BASE_URL "${baseUrl}" is not on the list of allowed hosts: ${ALLOWED_HOSTS.join(', ')}`);
  }

  const peakRate = env.PEAK_RATE ? Number(env.PEAK_RATE) : undefined;
  if (peakRate !== undefined && !(Number.isInteger(peakRate) && peakRate >= 1 && peakRate <= MAX_RATE)) {
    throw new Error(`PEAK_RATE must be a whole number from 1 to ${MAX_RATE}, not "${env.PEAK_RATE}"`);
  }

  if (env.HOLD && !/^\d+[sm]$/.test(env.HOLD)) {
    throw new Error(`HOLD must look like 30s or 5m, not "${env.HOLD}"`);
  }

  return {
    baseUrl,
    username: env.PIZZA_USERNAME || 'default',
    password: env.PIZZA_PASSWORD || '12345678',
    peakRate,
    hold: env.HOLD || undefined
  };
}
