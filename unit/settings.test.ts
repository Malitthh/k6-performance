import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readSettings } from '../src/config/settings.ts';

describe('settings', () => {
  it('works without any setting', () => {
    const settings = readSettings({});

    assert.equal(settings.baseUrl, 'https://quickpizza.grafana.com');
    assert.equal(settings.peakRate, undefined);
  });

  it('accepts your own copy of QuickPizza', () => {
    assert.equal(readSettings({ BASE_URL: 'http://localhost:3333/' }).baseUrl, 'http://localhost:3333');
  });

  const foreignSites = [
    'https://example.com',
    'https://quickpizza.grafana.com.example.com',
    'https://example.com/quickpizza.grafana.com',
    'https://quickpizza.grafana.com@example.com',
    'https://quickpizza.grafana.com:x@example.com',
    'not a url'
  ];

  for (const BASE_URL of foreignSites) {
    it(`never sends load to ${BASE_URL}`, () => {
      assert.throws(() => readSettings({ BASE_URL }), /not on the list of allowed hosts/);
    });
  }

  for (const PEAK_RATE of ['0', '5', '1.5', '-1', 'many']) {
    it(`refuses ${PEAK_RATE} journeys per second`, () => {
      assert.throws(() => readSettings({ PEAK_RATE }), /PEAK_RATE must be a whole number from 1 to 4/);
    });
  }

  for (const HOLD of ['30', '1h', 'long']) {
    it(`refuses the duration ${HOLD}`, () => {
      assert.throws(() => readSettings({ HOLD }), /HOLD must look like 30s or 5m/);
    });
  }
});
