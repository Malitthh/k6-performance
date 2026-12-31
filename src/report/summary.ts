export interface Metric {
  type: string;
  contains: string;
  values: Record<string, number>;
  thresholds?: Record<string, { ok: boolean }>;
}

export interface SummaryData {
  metrics: Record<string, Metric | undefined>;
}

const SLOW_CONNECTION_MS = 500;

/** Writes the result as a short text on the screen and as JSON for other tools. */
export function writeSummary(testName: string) {
  return (data: SummaryData): Record<string, string> => ({
    stdout: toText(testName, data),
    [`reports/${testName}-summary.json`]: JSON.stringify(data, null, 2)
  });
}

export function toText(testName: string, { metrics }: SummaryData): string {
  const lines = ['', `RESULT OF THE ${testName.toUpperCase()} TEST`, '', row('GOAL', 'LIMIT', 'MEASURED', '')];
  let missed = 0;

  for (const [name, metric] of Object.entries(metrics)) {
    for (const [limit, { ok }] of Object.entries(metric?.thresholds ?? {})) {
      const statistic = limit.split(/[<>=]/)[0] ?? '';
      lines.push(row(name, limit, format(metric, metric?.values[statistic]), ok ? 'met' : 'MISSED'));
      if (!ok) missed++;
    }
  }

  lines.push('', missed ? `${missed} goal(s) missed.` : 'All goals are met.', '', ...waitingTimes(metrics));
  lines.push(...warnings(metrics), '');
  return lines.join('\n');
}

function waitingTimes(metrics: SummaryData['metrics']): string[] {
  const metric = metrics.time_to_pizza;
  if (!metric) return [];
  const show = (statistic: string) => format(metric, metric.values[statistic]);
  return [
    'How long customers waited for a pizza:',
    `  half of them at most ${show('med')}, 95 of 100 at most ${show('p(95)')}, the slowest ${show('max')}`
  ];
}

/** Things that make the numbers above less trustworthy. */
function warnings(metrics: SummaryData['metrics']): string[] {
  const found: string[] = [];
  const dropped = metrics.dropped_iterations?.values.count ?? 0;
  if (dropped > 0) {
    found.push(`Warning: customers who never got in: ${dropped}. All virtual users were busy waiting.`);
  }
  const connecting = metrics.http_req_connecting?.values.max ?? 0;
  if (connecting > SLOW_CONNECTION_MS) {
    found.push(`Warning: opening a connection took up to ${Math.round(connecting)} ms. Your own network may be slow.`);
  }
  return found.length > 0 ? ['', ...found] : [];
}

function format(metric: Metric | undefined, value: number | undefined): string {
  if (value === undefined) return 'no data';
  if (metric?.contains === 'time') return `${Math.round(value)} ms`;
  return metric?.type === 'rate' ? `${(value * 100).toFixed(1)}%` : String(value);
}

function row(...[name = '', limit = '', measured = '', verdict = '']: string[]): string {
  return `  ${name.padEnd(42)}${limit.padEnd(14)}${measured.padEnd(12)}${verdict}`.trimEnd();
}
