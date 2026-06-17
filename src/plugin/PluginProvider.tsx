import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import type { PluginContract } from './types';
import { MessageBridge, isEmbedded } from './MessageBridge';

const PluginContext = createContext<PluginContract | null>(null);

export function usePlugin(): PluginContract | null {
  return useContext(PluginContext);
}

export function usePluginStrict(): PluginContract {
  const plugin = useContext(PluginContext);
  if (!plugin) throw new Error('usePluginStrict must be used within a PluginProvider');
  return plugin;
}

interface PluginProviderProps {
  config: PluginContract;
  children: ReactNode;
}

export function PluginProvider({ config, children }: PluginProviderProps) {
  return (
    <PluginContext.Provider value={config}>
      <BridgeHandler config={config} />
      {children}
    </PluginContext.Provider>
  );
}

function BridgeHandler({ config }: { config: PluginContract }) {
  const bridgeRef = useRef<MessageBridge | null>(null);

  useEffect(() => {
    if (!isEmbedded()) return;

    const bridge = new MessageBridge(config.allowedOrigin);
    bridgeRef.current = bridge;

    const unlisten = bridge.listen(() => {
      // Parent pong received — handshake complete
    });

    bridge.sendPing();

    return unlisten;
  }, [config.allowedOrigin]);

  return null;
}
