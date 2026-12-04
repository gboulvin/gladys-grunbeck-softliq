// -----------------------------------------------------------------------------
// Scene actions: operations a scene author places in a scene. Declared in the
// manifest `scene_actions`, handled here by the same `key`, registered by
// index.js with `gladys.onSceneAction`. Fields arrive resolved; the returned
// object holds the declared (scalar) outputs; a throw fails this action only.
//
// The scene TRIGGERS are the other direction: the service fires them when it
// sees a change (see src/devices/index.js). An action never fires one itself,
// or a scene bound to it would loop.
// -----------------------------------------------------------------------------

export const SCENE_ACTIONS = {
  // Read the softeners now instead of waiting for the next poll.
  async refresh(service, { config }) {
    const count = await service.refreshAll(config);
    return { refreshed: count };
  },

  // Start a regeneration of the chosen softener.
  async start_regeneration(service, { fields, config }) {
    const started = await service.startRegeneration(config, fields.device);
    if (!started) {
      throw new Error(`Unknown softener: ${fields.device}`);
    }
    return { started };
  },
};
