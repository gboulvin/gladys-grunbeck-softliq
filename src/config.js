// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. DEFAULT_CONFIG mirrors the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  email: '',
  password: '',
  // Seconds between two reads (Gladys polls once a minute at most).
  poll_frequency: 300,
  // The `salt_low` scene trigger fires when the remaining salt autonomy falls
  // to this many days.
  salt_alert_days: 14,
};

export function normalizeConfig(raw = {}) {
  const number = (key) => {
    const value = Number(raw[key] ?? DEFAULT_CONFIG[key]);
    return Number.isFinite(value) ? value : DEFAULT_CONFIG[key];
  };
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    email: String(raw.email ?? '').trim(),
    password: String(raw.password ?? ''),
    poll_frequency: number('poll_frequency'),
    salt_alert_days: number('salt_alert_days'),
  };
}
