import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { createService } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({ email: 'me@example.com', password: 'secret' });

// A scripted cloud: `state.parameters` is what the softener "reports".
export function fakeCloud() {
  const state = {
    parameters: { msaltrange: 40, mrescapa1: 80, mcountwater1: 1200, mcountreg: 3, mregstatus: 0 },
    regenerations: [],
  };
  const createClient = () => ({
    listDevices: async () => [{ id: 'abc-1', name: 'Cellar softener' }],
    getParameters: async () => ({ ...state.parameters }),
    refresh: async () => null,
    startRegeneration: async (id) => {
      state.regenerations.push(id);
    },
  });
  return { state, createClient };
}

export function setup(overrides = {}) {
  const gladys = createFakeGladys();
  const cloud = fakeCloud();
  const service = createService(gladys, { createClient: cloud.createClient });
  return { gladys, cloud, service, config: { ...config, ...overrides } };
}
