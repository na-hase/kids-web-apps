import * as drmModule from 'node-edge-tts/dist/drm.js';

// Use the library's existing connection parameters, with native Workers APIs.
const drm = drmModule.default ?? drmModule;
const escapeXml = text => text.replace(/[<>&"']/g, c => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));

export async function synthesize(text) {
  let url, major;
  try {
    if (typeof drm.generateSecMsGecToken_V2 !== 'function') throw new Error('missing export');
    url = new URL('https://api.msedgeservices.com/tts/cognitiveservices/websocket/v1');
    url.searchParams.set('Ocp-Apim-Subscription-Key', drm.TRUSTED_CLIENT_TOKEN);
    url.searchParams.set('Sec-MS-GEC', drm.generateSecMsGecToken_V2());
    url.searchParams.set('Sec-MS-GEC-Version', drm.SEC_MS_GEC_VERSION_V2);
    major = drm.CHROMIUM_FULL_VERSION.split('.')[0];
  } catch(e) { throw new Error('library-init-'+(e instanceof TypeError?'type':'error')); }
  const abort = new AbortController();
  const timer = setTimeout(()=>abort.abort(),12000);
  let response;
  try {
    response = await fetch(url, {
      headers: {
        Upgrade:'websocket',
        Origin:'chrome-extension://jdiccldimpdaibmpdkjnbmckianbfold',
        'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/'+major+'.0.0.0 Safari/537.36 Edg/'+major+'.0.0.0',
        'Cache-Control':'no-cache',
        'Accept-Language':'en-US,en;q=0.9'
      },
      signal:abort.signal, redirect:'manual'
    });
  } catch(e) { throw new Error(abort.signal.aborted?'connect-timeout':'connect-network'); }
  finally { clearTimeout(timer); }
  if(response.status!==101||!response.webSocket) {
    if(response.body) await response.body.cancel().catch(()=>{});
    const error=new Error('upstream-http-'+response.status);error.retryAfter=response.headers.get('Retry-After');throw error;
  }
  return receiveAudio(response.webSocket,text);
}

export function receiveAudio(ws,text) {
  return new Promise((resolve,reject)=>{
    let settled=false, chain=Promise.resolve(), size=0;
    const chunks=[];
    const timer=setTimeout(()=>finish('synthesis-timeout'),15000);
    function finish(code) {
      if(settled)return;
      settled=true;clearTimeout(timer);
      try{ws.close(code?1011:1000,code?'failed':'complete')}catch(e){}
      if(code){reject(new Error(code));return}
      if(size<500){reject(new Error('empty-audio'));return}
      const out=new Uint8Array(size);let offset=0;
      for(const chunk of chunks){out.set(chunk,offset);offset+=chunk.byteLength}
      resolve(out);
    }
    function enqueue(fn) {
      chain=chain.then(()=>settled?undefined:fn()).catch(()=>finish('frame-decode'));
    }
    try {
      // Accept both Blob and ArrayBuffer frames, including older runtime behavior.
      ws.addEventListener('message',event=>enqueue(async()=>{
        const data=event.data;
        if(typeof data==='string'){
          if(/(?:^|\r\n)Path:turn\.end(?:\r\n|$)/i.test(data))finish();
          return;
        }
        const buffer=data instanceof Blob?await data.arrayBuffer():data;
        const bytes=buffer instanceof ArrayBuffer?new Uint8Array(buffer):ArrayBuffer.isView(buffer)?new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength):null;
        if(!bytes||bytes.byteLength<2){finish('frame-decode');return}
        const start=2+new DataView(bytes.buffer,bytes.byteOffset,2).getUint16(0);
        if(start>bytes.byteLength){finish('frame-decode');return}
        const payload=bytes.slice(start);
        size+=payload.byteLength;if(size>512000){finish('size');return}
        if(payload.byteLength)chunks.push(payload);
      }));
      ws.addEventListener('close',()=>enqueue(()=>finish('socket-closed')));
      ws.addEventListener('error',()=>finish('socket-error'));
      ws.accept();
    }catch(e){finish('socket-accept');return}
    try{
      ws.send('Content-Type:application/json; charset=utf-8\r\nPath:speech.config\r\n\r\n'+JSON.stringify({context:{synthesis:{audio:{metadataoptions:{sentenceBoundaryEnabled:'false',wordBoundaryEnabled:'true'},outputFormat:'audio-24khz-48kbitrate-mono-mp3'}}}}));
      const requestId=crypto.randomUUID().replace(/-/g,'');
      ws.send('X-RequestId:'+requestId+'\r\nContent-Type:application/ssml+xml\r\nPath:ssml\r\n\r\n'+'<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="ja-JP-NanamiNeural"><prosody rate="-12%" pitch="default" volume="default">'+escapeXml(text)+'</prosody></voice></speak>');
    }catch(e){finish('socket-send')}
  });
}
