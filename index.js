// -----------------------------------------------------------------------------
// Entry point of the Grünbeck softliQ integration. SDK wiring only: the
// handlers are registered BEFORE connect(); the work lives in src/.
// -----------------------------------------------------------------------------

import { GladysIntegration, logger } from '@gladysassistant/integration-sdk';
import { normalizeConfig } from './src/config.js';
import { createService } from './src/devices/index.js';
import { SCENE_ACTIONS } from './src/scenes.js';
import { WIDGETS, refreshWidgets } from './src/widgets.js';

const gladys = new GladysIntegration();
const service = createService(gladys);

// Current configuration (hot-reloaded via onConfigUpdated).
let config = normalizeConfig();

const CONNECTION_FAILED = {
  en: 'Cannot reach the Grünbeck cloud, check the account and the logs.',
  fr: 'Impossible de joindre le cloud Grünbeck, vérifiez le compte et les logs.',
  de: 'Die Grünbeck-Cloud ist nicht erreichbar, prüfen Sie Konto und Logs.',
  es: 'No se puede acceder a la nube de Grünbeck, compruebe la cuenta y los registros.',
};

// Publish the softeners of the account, then report the connection status.
async function publishDevices() {
  try {
    await gladys.publishDiscoveredDevices(await service.discover(config));
    await gladys.setConnectionStatus(true);
  } catch (err) {
    // Never log the credentials: the message of the error holds none.
    logger.error('Publishing the softeners failed', err);
    await gladys.setConnectionStatus(false, CONNECTION_FAILED).catch(() => {});
  }
}

gladys.onScanRequest(async () => {
  logger.info('onScanRequest -> publishing discovered devices');
  await gladys.publishDiscoveredDevices(await service.discover(config));
});

gladys.onPoll(async (device) => {
  if (!(await service.poll(device, config))) {
    logger.debug(`onPoll skipped (not due) for ${device.external_id}`);
  }
});

// Manifest action: button of the Configuration screen.
gladys.onAction('test_connection', async () => {
  const count = await service.testConnection(config);
  return {
    en: `Connected: ${count} softener(s) found.`,
    fr: `Connecté : ${count} adoucisseur(s) trouvé(s).`,
    de: `Verbunden: ${count} Enthärtungsanlage(n) gefunden.`,
    es: `Conectado: ${count} descalcificador(es) encontrado(s).`,
  };
});

for (const [actionKey, handler] of Object.entries(SCENE_ACTIONS)) {
  gladys.onSceneAction(actionKey, (fields) => handler(service, { fields, config }));
}

for (const [widgetKey, widget] of Object.entries(WIDGETS)) {
  gladys.onWidgetGet(widgetKey, (request) => widget.get(gladys, { ...request, service, config }));
  if (typeof widget.action === 'function') {
    gladys.onWidgetAction(widgetKey, (actionKey, params, { settings }) =>
      widget.action(gladys, { actionKey, params, settings, service, config }),
    );
  }
}

gladys.onConfigUpdated(async (newConfig) => {
  logger.info('onConfigUpdated -> new configuration received');
  config = normalizeConfig(newConfig);
  await publishDevices();
  refreshWidgets(gladys);
});

gladys.on('connected', async () => {
  try {
    config = normalizeConfig(await gladys.getConfig());
    await publishDevices();
    refreshWidgets(gladys);
  } catch (err) {
    logger.error('Post-connection initialization failed', err);
  }
});

gladys.handleShutdown((signal) => {
  logger.info(`Received ${signal} -> graceful shutdown`);
});

logger.info('Starting the Grünbeck softliQ integration...');
gladys.connect().catch((err) => {
  logger.error('Initial connection failed', err);
  process.exit(1);
});
