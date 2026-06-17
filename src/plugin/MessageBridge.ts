const BRIDGE_CHANNEL = 'squash:optimizer';

export function isEmbedded(): boolean {
  return typeof window !== 'undefined' && window.parent !== window;
}

export interface BridgePayload {
  channel: typeof BRIDGE_CHANNEL;
  type: 'COMPLETE' | 'ERROR' | 'PING' | 'PONG';
  payload: {
    blob?: Blob;
    fileName?: string;
    mimeType?: string;
    size?: number;
    error?: string;
  };
}

export interface ParentRequest {
  channel: typeof BRIDGE_CHANNEL;
  type: 'PROCESS' | 'PONG';
  payload: {
    file?: File;
    assetId?: string;
  };
}

export class MessageBridge {
  private allowedOrigin: string;
  private parentOrigin: string | null = null;

  constructor(allowedOrigin = '*') {
    this.allowedOrigin = allowedOrigin;
  }

  listen(onRequest?: (req: ParentRequest) => void): () => void {
    const handler = (e: MessageEvent) => {
      if (this.allowedOrigin !== '*' && e.origin !== this.allowedOrigin) return;
      if (!e.data || e.data.channel !== BRIDGE_CHANNEL) return;

      this.parentOrigin = e.origin;

      if (e.data.type === 'PING') {
        this.post({ type: 'PONG', payload: {} });
        return;
      }

      onRequest?.(e.data as ParentRequest);
    };

    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }

  sendComplete(blob: Blob, fileName: string, mimeType: string): void {
    this.post({
      type: 'COMPLETE',
      payload: { blob, fileName, mimeType, size: blob.size },
    });
  }

  sendError(error: string): void {
    this.post({
      type: 'ERROR',
      payload: { error },
    });
  }

  sendPing(): void {
    this.post({ type: 'PING', payload: {} });
  }

  post(msg: Omit<BridgePayload, 'channel'>): void {
    if (!window.parent || window.parent === window) return;
    const targetOrigin = this.parentOrigin || this.allowedOrigin;
    window.parent.postMessage(
      { channel: BRIDGE_CHANNEL, ...msg },
      targetOrigin === '*' ? '*' : targetOrigin,
    );
  }
}
