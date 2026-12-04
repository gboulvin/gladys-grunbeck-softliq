import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDevice,
  buildStates,
  detectEvents,
  parseParameters,
} from '../src/devices/softener.js';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { setup } from './helpers.js';

test('the discovery payload is accepted by the fake Gladys (feature fields included)', async () => {
  const { gladys, service, config } = setup();
  await gladys.publishDiscoveredDevices(await service.discover(config));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.name, 'Cellar softener');
  assert.equal(device.features.length, 5);
  for (const feature of device.features) {
    for (const field of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
      assert.notEqual(feature[field], undefined, `${feature.external_id} lacks ${field}`);
    }
  }
});

test('the external id comes from the cloud id, not from the name', () => {
  const gladys = createFakeGladys();
  const a = buildDevice(gladys, { id: 'abc-1', name: 'One' });
  const b = buildDevice(gladys, { id: 'abc-1', name: 'Renamed' });
  assert.equal(a.external_id, b.external_id);
});

test('parseParameters leaves out what the cloud does not send', () => {
  const snapshot = parseParameters({ msaltrange: '12', mregstatus: 1 });
  assert.equal(snapshot.saltRangeDays, 12);
  assert.equal(snapshot.regenerating, true);
  assert.equal(snapshot.capacityPercent, undefined);
  const gladys = createFakeGladys();
  assert.equal(buildStates(gladys, 'abc-1', snapshot).length, 2);
});

test('detectEvents fires on edges only, never on the first read', () => {
  const config = { salt_alert_days: 14 };
  const idle = { regenerating: false, saltRangeDays: 20 };
  assert.deepEqual(detectEvents(undefined, idle, config), []);
  assert.deepEqual(detectEvents(idle, idle, config), []);
  assert.deepEqual(detectEvents(idle, { regenerating: true, saltRangeDays: 20 }, config), [
    'regeneration_started',
  ]);
  assert.deepEqual(detectEvents({ regenerating: true }, { regenerating: false }, config), [
    'regeneration_finished',
  ]);
  assert.deepEqual(detectEvents(idle, { regenerating: false, saltRangeDays: 14 }, config), [
    'salt_low',
  ]);
  assert.deepEqual(
    detectEvents({ saltRangeDays: 10 }, { saltRangeDays: 9 }, config),
    [],
    'already low: no new alert',
  );
});

test('poll publishes the states and fires the events of a regeneration', async () => {
  const { gladys, cloud, service, config } = setup({ poll_frequency: 60 });
  await gladys.publishDiscoveredDevices(await service.discover(config));
  const [device] = gladys.fake.discoveredDevices;

  assert.equal(await service.poll(device, config), true);
  assert.equal(gladys.fake.states.length, 5);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'first read fires nothing');

  cloud.state.parameters.mregstatus = 1;
  cloud.state.parameters.msaltrange = 10;
  assert.equal(await service.poll(device, config), false, 'not due yet');
  await service.refreshAll(config);
  const keys = gladys.fake.sceneEvents.map((event) => event.key).sort();
  assert.deepEqual(keys, ['regeneration_started', 'salt_low']);
  assert.equal(gladys.fake.sceneEvents[0].data.device, device.external_id);
});

test('a slow refresh interval skips the polls in between', async () => {
  const { gladys, service, config } = setup({ poll_frequency: 600 });
  await gladys.publishDiscoveredDevices(await service.discover(config));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(await service.poll(device, config), true);
  assert.equal(await service.poll(device, config), false);
});

test('without credentials the service explains what is missing', async () => {
  const { service } = setup({ email: '', password: '' });
  await assert.rejects(() => service.discover({ email: '', password: '' }), /account/);
});
