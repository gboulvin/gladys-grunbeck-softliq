import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { SOFTENER_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { setup } from './helpers.js';

const widget = WIDGETS[SOFTENER_STATUS_WIDGET];
const getContent = (ctx) =>
  widget.get(ctx.gladys, {
    settings: {},
    language: 'en',
    units: 'metric',
    service: ctx.service,
    config: ctx.config,
  });

test('without softener the widget says so, and is valid', async () => {
  const content = await getContent(setup());
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('with a softener the content is valid and its live tiles are published features', async () => {
  const ctx = setup();
  await ctx.service.refreshAll(ctx.config);
  await ctx.gladys.publishDiscoveredDevices(await ctx.service.discover(ctx.config));
  const content = await getContent(ctx);
  assert.deepEqual(validateWidgetContent(content), []);
  const featureIds = new Set(
    ctx.gladys.fake.discoveredDevices.flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = content.components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 2);
  for (const tile of tiles) assert.ok(featureIds.has(tile.device_feature));
});

test('the refresh button reads the softeners; an unknown action fails', async () => {
  const ctx = setup();
  await widget.action(ctx.gladys, {
    actionKey: 'refresh',
    service: ctx.service,
    config: ctx.config,
  });
  assert.equal(ctx.gladys.fake.states.length, 5);
  await assert.rejects(
    () => widget.action(ctx.gladys, { actionKey: 'x', service: ctx.service, config: ctx.config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges the widget', () => {
  const { gladys } = setup();
  refreshWidgets(gladys);
  assert.ok(gladys.fake.widgetRefreshes.length > 0);
});
