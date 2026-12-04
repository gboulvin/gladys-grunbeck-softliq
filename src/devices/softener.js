// -----------------------------------------------------------------------------
// Device type: SOFTENER (one Grünbeck softliQ water softener).
//
// Pure functions: discovery payload, cloud parameters -> states, and the scene
// events a change of state means. The network and the publication live in
// ./index.js.
// -----------------------------------------------------------------------------

import {
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { PARAMETER } from '../gruenbeck.js';

export const DEVICE_TYPE = 'softener';

// Scene triggers fired by the softener (declared in the manifest).
export const TRIGGERS = {
  REGENERATION_STARTED: 'regeneration_started',
  REGENERATION_FINISHED: 'regeneration_finished',
  SALT_LOW: 'salt_low',
};

export const FEATURE = {
  SALT_RANGE: 'salt-range',
  CAPACITY: 'capacity',
  WATER: 'water-counter',
  REGENERATIONS: 'regeneration-count',
  REGENERATING: 'regenerating',
};

const sensor = (name, key, ids, extra) => ({
  name,
  external_id: ids.feature(key),
  read_only: true,
  has_feedback: false,
  keep_history: true,
  ...extra,
});

/**
 * Discovery payload of one cloud device.
 * The external id is built from the id the cloud gives the softener, never
 * from its name (the user can rename it).
 */
export function buildDevice(gladys, cloudDevice) {
  const ids = gladys.externalIds(DEVICE_TYPE, String(cloudDevice.id));
  return {
    name: cloudDevice.name || `Grünbeck softliQ ${cloudDevice.serialNumber ?? cloudDevice.id}`,
    external_id: ids.device,
    should_poll: true,
    poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
    features: [
      sensor('Salt autonomy', FEATURE.SALT_RANGE, ids, {
        category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
        unit: DEVICE_FEATURE_UNITS.DAYS,
        min: 0,
        max: 365,
      }),
      sensor('Remaining capacity', FEATURE.CAPACITY, ids, {
        category: DEVICE_FEATURE_CATEGORIES.LEVEL_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
        unit: DEVICE_FEATURE_UNITS.PERCENT,
        min: 0,
        max: 100,
      }),
      sensor('Soft water counter', FEATURE.WATER, ids, {
        category: DEVICE_FEATURE_CATEGORIES.VOLUME_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.DECIMAL,
        unit: DEVICE_FEATURE_UNITS.LITER,
        min: 0,
        max: 100000000,
      }),
      sensor('Regenerations', FEATURE.REGENERATIONS, ids, {
        category: DEVICE_FEATURE_CATEGORIES.COUNTER_SENSOR,
        type: DEVICE_FEATURE_TYPES.SENSOR.INTEGER,
        min: 0,
        max: 1000000,
      }),
      sensor('Regeneration running', FEATURE.REGENERATING, ids, {
        category: DEVICE_FEATURE_CATEGORIES.SWITCH,
        type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
        min: 0,
        max: 1,
      }),
    ],
  };
}

const finite = (value) => {
  const number = typeof value === 'string' && value.trim() === '' ? NaN : Number(value);
  return Number.isFinite(number) ? number : undefined;
};

/**
 * Normalize the cloud `parameters` answer. A value the cloud does not send is
 * left out (`undefined`), so it is neither published nor mistaken for 0.
 */
export function parseParameters(parameters = {}) {
  const status = finite(parameters[PARAMETER.REGENERATION_STATUS]);
  return {
    saltRangeDays: finite(parameters[PARAMETER.SALT_RANGE_DAYS]),
    capacityPercent: finite(parameters[PARAMETER.CAPACITY_PERCENT]),
    waterCounter: finite(parameters[PARAMETER.WATER_COUNTER]),
    regenerationCount: finite(parameters[PARAMETER.REGENERATION_COUNT]),
    regenerating: status === undefined ? undefined : status > 0,
  };
}

/** Batch for `publishStates`. */
export function buildStates(gladys, cloudId, snapshot) {
  const ids = gladys.externalIds(DEVICE_TYPE, String(cloudId));
  const values = [
    [FEATURE.SALT_RANGE, snapshot.saltRangeDays],
    [FEATURE.CAPACITY, snapshot.capacityPercent],
    [FEATURE.WATER, snapshot.waterCounter],
    [FEATURE.REGENERATIONS, snapshot.regenerationCount],
    [
      FEATURE.REGENERATING,
      snapshot.regenerating === undefined ? undefined : +snapshot.regenerating,
    ],
  ];
  return values
    .filter(([, state]) => state !== undefined)
    .map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state }));
}

/**
 * Scene events a change from `previous` to `next` means. Edges only: a value
 * that stays the same fires nothing, and the very first read (no `previous`)
 * fires nothing either (a restart is not an event).
 */
export function detectEvents(previous, next, config) {
  const events = [];
  if (!previous) {
    return events;
  }
  if (previous.regenerating === false && next.regenerating === true) {
    events.push(TRIGGERS.REGENERATION_STARTED);
  }
  if (previous.regenerating === true && next.regenerating === false) {
    events.push(TRIGGERS.REGENERATION_FINISHED);
  }
  const limit = config.salt_alert_days;
  if (
    previous.saltRangeDays !== undefined &&
    next.saltRangeDays !== undefined &&
    previous.saltRangeDays > limit &&
    next.saltRangeDays <= limit
  ) {
    events.push(TRIGGERS.SALT_LOW);
  }
  return events;
}
