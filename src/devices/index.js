// -----------------------------------------------------------------------------
// Softener service: the cloud client, the last known state of every softener
// and the dispatch of Gladys' requests (discovery, poll, commands).
//
// The devices are discovered from the user's Grünbeck account, not hard-coded:
// one Gladys device per softener, keyed by the id the cloud gives it.
// -----------------------------------------------------------------------------

import { createLogger, DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createCloudClient } from '../gruenbeck.js';
import {
  DEVICE_TYPE,
  buildDevice,
  buildStates,
  detectEvents,
  parseParameters,
} from './softener.js';

const logger = createLogger({ name: 'softener' });

// Gladys' poll ticks drift by a few milliseconds: a read due within the next
// half-minute runs now, so a 300 s interval does not slip to 360 s.
const POLL_TOLERANCE_MS = DEVICE_POLL_FREQUENCIES.EVERY_MINUTES / 2;

/**
 * @param {import('@gladysassistant/integration-sdk').GladysIntegration} gladys
 * @param {{ createClient?: typeof createCloudClient }} [options] injectable for the tests
 */
export function createService(gladys, { createClient = createCloudClient } = {}) {
  let client = null;
  let clientKey = '';
  // cloud id -> { snapshot, name, externalId }
  const known = new Map();
  const lastReads = new Map();

  function getClient(config) {
    if (!config.email || !config.password) {
      throw new Error('Enter your Grünbeck account (email and password) in the configuration.');
    }
    const key = `${config.email}\n${config.password}`;
    if (!client || key !== clientKey) {
      client = createClient({ email: config.email, password: config.password });
      clientKey = key;
      known.clear();
    }
    return client;
  }

  async function readDevice(config, cloudId) {
    const parameters = await getClient(config).getParameters(cloudId);
    return parseParameters(parameters);
  }

  /** Publish the states and fire the scene events a new snapshot means. */
  async function ingest(config, cloudId, snapshot) {
    const entry = known.get(cloudId);
    const events = detectEvents(entry?.snapshot, snapshot, config);
    known.set(cloudId, { ...entry, snapshot });
    const states = buildStates(gladys, cloudId, snapshot);
    if (states.length > 0) {
      await gladys.publishStates(states);
    }
    for (const key of events) {
      const data = {
        device: gladys.externalIds(DEVICE_TYPE, String(cloudId)).device,
        salt_range_days: snapshot.saltRangeDays ?? null,
        regeneration_count: snapshot.regenerationCount ?? null,
      };
      try {
        await gladys.publishSceneEvent(key, data);
      } catch (err) {
        logger.error(`Scene event ${key} failed`, err);
      }
    }
    return events;
  }

  /** Cloud devices -> discovery payload (also remembers them). */
  async function discover(config) {
    const cloudDevices = await getClient(config).listDevices();
    return cloudDevices.map((cloudDevice) => {
      const device = buildDevice(gladys, cloudDevice);
      known.set(String(cloudDevice.id), {
        ...known.get(String(cloudDevice.id)),
        name: device.name,
        externalId: device.external_id,
      });
      return device;
    });
  }

  function cloudIdOf(externalId) {
    for (const [cloudId, entry] of known) {
      if (entry.externalId === externalId) {
        return cloudId;
      }
    }
    return undefined;
  }

  return {
    discover,

    /** Known softeners as `{ cloudId, name, externalId, snapshot }`. */
    list: () => [...known].map(([cloudId, entry]) => ({ cloudId, ...entry })),

    cloudIdOf,

    /**
     * `onPoll` dispatcher, at the refresh interval of the config: resolves
     * `true` when the device was read, `false` when the poll was skipped.
     */
    async poll(device, config) {
      if (cloudIdOf(device.external_id) === undefined) {
        await discover(config);
      }
      const cloudId = cloudIdOf(device.external_id);
      if (cloudId === undefined) {
        throw new Error(`Unknown softener ${device.external_id}`);
      }
      const now = Date.now();
      const last = lastReads.get(cloudId);
      if (last !== undefined && now - last < config.poll_frequency * 1000 - POLL_TOLERANCE_MS) {
        return false;
      }
      await ingest(config, cloudId, await readDevice(config, cloudId));
      lastReads.set(cloudId, now);
      return true;
    },

    /** Read every softener now (refresh action, widget button). */
    async refreshAll(config) {
      if (known.size === 0) {
        await discover(config);
      }
      for (const cloudId of known.keys()) {
        await ingest(config, cloudId, await readDevice(config, cloudId));
        lastReads.set(cloudId, Date.now());
      }
      return known.size;
    },

    /** Start a regeneration; resolves `false` for an unknown device. */
    async startRegeneration(config, externalId) {
      if (known.size === 0) {
        await discover(config);
      }
      const cloudId = cloudIdOf(externalId);
      if (cloudId === undefined) {
        return false;
      }
      await getClient(config).startRegeneration(cloudId);
      return true;
    },

    /** Sign in and count the softeners (the `test_connection` action). */
    async testConnection(config) {
      const devices = await discover(config);
      return devices.length;
    },
  };
}
