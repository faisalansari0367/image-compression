export interface CustomAction {
  id: string;
  label: string;
  icon?: string;
  variant?: 'primary' | 'secondary';
  onProcessComplete: (blob: Blob, fileName: string, mimeType: string) => void | Promise<void>;
}

export interface ThemeOverride {
  accent?: string;
  accentHover?: string;
  bg?: string;
  surface?: string;
  border?: string;
  heading?: string;
  body?: string;
  muted?: string;
  radius?: string;
}

export type HookStage = 'beforeOptimize' | 'afterOptimize';

export interface Hooks {
  beforeOptimize?: (asset: { id: string; name: string; size: number }) => void | Promise<void>;
  afterOptimize?: (asset: { id: string; name: string; size: number; compressedSize: number }) => void | Promise<void>;
}

export interface PluginContract {
  actions: CustomAction[];
  themeOverride?: ThemeOverride;
  hooks?: Hooks;
  allowedOrigin?: string;
}
