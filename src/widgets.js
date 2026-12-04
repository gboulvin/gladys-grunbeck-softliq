// -----------------------------------------------------------------------------
// Dashboard widget "softener_status": the essentials of the softeners.
//
// Declarative content (no HTML): live device-bound tiles for the salt autonomy
// and the remaining capacity (they follow the published states by
// themselves), a status row for the regeneration and a refresh button.
// -----------------------------------------------------------------------------

import { WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { DEVICE_TYPE, FEATURE } from './devices/softener.js';

export const SOFTENER_STATUS_WIDGET = 'softener_status';
const REFRESH_ACTION = 'refresh';

const text = (en, fr, de, es) => ({ en, fr, de, es });

// A softener shown on the widget, at most this many (the content budget).
const MAX_SOFTENERS = 2;

export const WIDGETS = {
  [SOFTENER_STATUS_WIDGET]: {
    async get(gladys, { service }) {
      const softeners = service.list().slice(0, MAX_SOFTENERS);
      if (softeners.length === 0) {
        return {
          ttl_seconds: 60,
          components: [
            {
              type: 'text',
              text: text(
                'No softener found. Check the account in the configuration.',
                'Aucun adoucisseur trouvé. Vérifiez le compte dans la configuration.',
                'Keine Enthärtungsanlage gefunden. Prüfen Sie das Konto in der Konfiguration.',
                'No se ha encontrado ningún descalcificador. Compruebe la cuenta en la configuración.',
              ),
            },
          ],
        };
      }
      const components = [];
      for (const { cloudId, name, snapshot } of softeners) {
        const ids = gladys.externalIds(DEVICE_TYPE, cloudId);
        components.push(
          {
            type: 'value',
            label: text('Salt autonomy', 'Autonomie en sel', 'Salzreichweite', 'Autonomía de sal'),
            icon: 'box',
            device_feature: ids.feature(FEATURE.SALT_RANGE),
          },
          {
            type: 'value',
            label: text(
              'Remaining capacity',
              'Capacité restante',
              'Restkapazität',
              'Capacidad restante',
            ),
            icon: 'droplet',
            device_feature: ids.feature(FEATURE.CAPACITY),
          },
          {
            type: 'status',
            items: [
              {
                label: text(
                  `Regeneration (${name})`,
                  `Régénération (${name})`,
                  `Regeneration (${name})`,
                  `Regeneración (${name})`,
                ),
                icon: 'refresh-cw',
                value: snapshot?.regenerating
                  ? text('Running', 'En cours', 'Läuft', 'En curso')
                  : text('Idle', 'Au repos', 'Bereit', 'En reposo'),
                color: snapshot?.regenerating ? WIDGET_COLORS.INFO : WIDGET_COLORS.SUCCESS,
              },
            ],
          },
        );
      }
      components.push({
        type: 'button',
        label: text('Refresh', 'Actualiser', 'Aktualisieren', 'Actualizar'),
        icon: 'refresh-cw',
        style: 'secondary',
        action: { key: REFRESH_ACTION },
      });
      return { ttl_seconds: 300, components };
    },

    async action(gladys, { actionKey, service, config }) {
      if (actionKey === REFRESH_ACTION) {
        await service.refreshAll(config);
        return text('Refreshed.', 'Actualisé.', 'Aktualisiert.', 'Actualizado.');
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Nudge the core to re-pull the widgets now instead of at the content TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
