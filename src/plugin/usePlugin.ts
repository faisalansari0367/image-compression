import { usePlugin } from './PluginProvider';
import { MessageBridge, isEmbedded } from './MessageBridge';

let globalBridge: MessageBridge | null = null;

export function getBridge(): MessageBridge {
  if (!globalBridge) globalBridge = new MessageBridge();
  return globalBridge;
}

export function usePluginActions() {
  const plugin = usePlugin();

  const actions = plugin?.actions ?? [];
  const hasCustomActions = actions.length > 0;

  const isInIframe = !hasCustomActions && isEmbedded();

  const executeAction = (
    actionId: string,
    blob: Blob,
    fileName: string,
    mimeType: string,
  ) => {
    const action = actions.find(a => a.id === actionId);
    if (action) {
      return action.onProcessComplete(blob, fileName, mimeType);
    }
  };

  const sendToParent = (blob: Blob, fileName: string, mimeType: string) => {
    getBridge().sendComplete(blob, fileName, mimeType);
  };

  return { actions, hasCustomActions, isInIframe, executeAction, sendToParent };
}
