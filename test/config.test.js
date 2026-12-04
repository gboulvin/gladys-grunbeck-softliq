import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig applies the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig forces the types and trims the email', () => {
  const config = normalizeConfig({
    email: ' a@b.de ',
    poll_frequency: '120',
    salt_alert_days: 'x',
  });
  assert.equal(config.email, 'a@b.de');
  assert.equal(config.poll_frequency, 120);
  assert.equal(config.salt_alert_days, DEFAULT_CONFIG.salt_alert_days);
});
