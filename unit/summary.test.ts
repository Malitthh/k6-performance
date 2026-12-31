import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { type Metric, toText } from '../src/report/summary.ts';

const time = (values: Record<string, number>, thresholds?: Metric['thresholds']): Metric => ({
  type: 'trend',
  contains: 'time',
  values,
  thresholds
});

describe('summary', () => {
  it('says that all goals are met', () => {
    const text = toText('load', {
      metrics: { time_to_pizza: time({ 'p(95)': 640.4 }, { 'p(95)<1500': { ok: true } }) }
    });

    assert.match(text, /time_to_pizza +p\(95\)<1500 +640 ms +met/);
    assert.match(text, /All goals are met/);
  });

  it('points at a missed goal', () => {
    const failed: Metric = {
      type: 'rate',
      contains: 'default',
      values: { rate: 0.123 },
      thresholds: { 'rate<0.01': { ok: false } }
    };

    const text = toText('load', { metrics: { http_req_failed: failed } });

    assert.match(text, /http_req_failed +rate<0.01 +12.3% +MISSED/);
    assert.match(text, /1 goal\(s\) missed/);
  });

  it('warns when customers never got in and when the own network is slow', () => {
    const dropped: Metric = { type: 'counter', contains: 'default', values: { count: 7 } };

    const text = toText('load', { metrics: { dropped_iterations: dropped, http_req_connecting: time({ max: 1200 }) } });

    assert.match(text, /customers who never got in: 7\./);
    assert.match(text, /up to 1200 ms/);
  });
});
