import type { PluginContract, CustomAction, ThemeOverride, Hooks } from './types';

export type { PluginContract, CustomAction, ThemeOverride, Hooks };

export function defineConfig(config: PluginContract): PluginContract {
  return config;
}
