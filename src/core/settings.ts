import { MODULE_ID } from "@utils/constants";

export const SETTINGS_KEYS = {
  STORE: "store",
} as const;

type SettingsKey = typeof SETTINGS_KEYS[keyof typeof SETTINGS_KEYS];

export function registerSettings(): void {
  game.settings.register(MODULE_ID, SETTINGS_KEYS.STORE, {
    scope:   "world",
    config:  false,
    type:    Object,
    default: { version: 1, conditions: {} },
  });
}

export function getSetting<T>(key: SettingsKey): T {
  return game.settings.get(MODULE_ID, key) as T;
}