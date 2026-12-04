# Grünbeck softliQ

Grünbeck softliQ water softeners via the cloud: salt level, consumption, regeneration

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Grünbeck softliQ** and click **Install**.
3. Wait for the container to start.

## Configuration

Open the **Configuration** tab and enter the email and password of your Grünbeck (softliQ app) account. Optionally set the refresh interval (one minute minimum) and the low salt alert threshold in days. Use the **Test the connection** button: it signs in and counts your softeners. The integration talks to the Grünbeck **cloud** only; nothing is read on the local network.

## Usage

Each softener of your account becomes a device with: salt autonomy (days), remaining capacity (%), soft water counter, number of regenerations and regeneration running. Add them to your dashboards and scenes.

### Scenes and dashboards

- **Triggers**: _Regeneration started_, _Regeneration finished_, _Salt running low_ (autonomy at or under the alert threshold). Each can be filtered by softener.
- **Actions**: _Refresh the softeners_ and _Start a regeneration_.
- **Widget**: _Water softener_ shows the salt autonomy, the remaining capacity, the regeneration state and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-grunbeck-softliq/issues). This integration is not made by Grünbeck.
