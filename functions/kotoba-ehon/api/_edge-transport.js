import { EdgeTTS } from 'node-edge-tts';
import drm from 'node-edge-tts/dist/drm.js';
import { Buffer } from 'node:buffer';

// Keep the pinned library's synthesis protocol; replace only its Node transport.
export class WorkerEdgeTTS extends EdgeTTS {
  async _connectWebSocket() {
    const url = new URL('https://api.msedgeservices.com/tts/cognitiveservices/websocket/v1');
    url.searchParams.set('Ocp-Apim-Subscription-Key', drm.TRUSTED_CLIENT_TOKEN);
    url.searchParams.set('Sec-MS-GEC', drm.generateSecMsGecToken_V2());
    url.searchParams.set('Sec-MS-GEC-Version', drm.SEC_MS_GEC_VERSION_V2);
    const major = drm.CHROMIUM_FULL_VERSION.split('.')[0];
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 12000);
    let response;
    try {
      response = await fetch(url, {
        headers: {
          Upgrade: 'websocket',
          Origin: 'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+major+'.0.0.0 Safari/537.36 Edg/'+major+'.0.0.0',
          'Cache-Control': 'no-cache',
          'Accept-Language': 'en-US,en;q=0.9'
        }, signal: abort.signal, redirect: 'manual'
      });
    } catch (e) { throw new Error(abort.signal.aborted ? 'connect-timeout' : 'connect-network'); }
    finally { clearTimeout(timer); }
    const ws = response.webSocket;
    if (!ws || response.status !== 101) {
      if (response.body) await response.body.cancel().catch(()=>{});
      throw new Error('upstream-http-'+response.status);
    }
    return wrapSocket(ws);
  }
}

export function wrapSocket(ws) {
  const handlers = new Map();
  const emit = (name, ...args) => {
    for (const fn of [...(handlers.get(name)||[])]) fn(...args);
  };
  ws.binaryType = 'arraybuffer';
  ws.addEventListener('message', event => {
    try {
      const data = event.data;
      if (typeof data === 'string') emit('message', Buffer.from(data), false);
      else if (data instanceof ArrayBuffer || ArrayBuffer.isView(data)) emit('message', Buffer.from(data), true);
      else emit('error', new Error('frame-decode'));
    } catch(e) { emit('error', new Error('frame-decode')); }
  });
  ws.addEventListener('close', event => emit('close', event.code));
  ws.addEventListener('error', () => emit('error', new Error('socket-error')));
  ws.accept();
  return {
    get readyState() { return ws.readyState; },
    on(name, fn) {
      if (!handlers.has(name)) handlers.set(name, new Set());
      handlers.get(name).add(fn);
      return this;
    },
    off(name, fn) { handlers.get(name)?.delete(fn); return this; },
    send(data) { ws.send(data); },
    close() { try { ws.close(1000, 'complete'); } catch(e) {} },
    terminate() { try { ws.close(1011, 'stopped'); } catch(e) {} }
  };
}
