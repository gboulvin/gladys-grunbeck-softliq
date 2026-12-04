import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { setup } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);

test('refresh reads every softener and returns the declared output', async () => {
  const { gladys, service, config } = setup();
  const outputs = await SCENE_ACTIONS.refresh(service, { fields: {}, config });
  assert.deepEqual(outputs, { refreshed: 1 });
  assert.equal(gladys.fake.states.length, 5);
  const declared = manifest.scene_actions
    .find((a) => a.key === 'refresh')
    .outputs.map((o) => o.key);
  assert.deepEqual(Object.keys(outputs), declared);
});

test('start_regeneration asks the cloud, and fails on an unknown softener', async () => {
  const { gladys, cloud, service, config } = setup();
  await gladys.publishDiscoveredDevices(await service.discover(config));
  const [device] = gladys.fake.discoveredDevices;
  const outputs = await SCENE_ACTIONS.start_regeneration(service, {
    fields: { device: device.external_id },
    config,
  });
  assert.deepEqual(outputs, { started: true });
  assert.deepEqual(cloud.state.regenerations, ['abc-1']);
  await assert.rejects(
    () => SCENE_ACTIONS.start_regeneration(service, { fields: { device: 'nope' }, config }),
    /Unknown softener/,
  );
});

test('the scene triggers are fired through the SDK and accepted by the fake Gladys', async () => {
  const { gladys, cloud, service, config } = setup({ poll_frequency: 60 });
  await gladys.publishDiscoveredDevices(await service.discover(config));
  const [device] = gladys.fake.discoveredDevices;
  await service.poll(device, config);
  cloud.state.parameters.mregstatus = 1;
  await service.refreshAll(config);
  assert.equal(gladys.fake.sceneEvents[0].key, 'regeneration_started');
});
