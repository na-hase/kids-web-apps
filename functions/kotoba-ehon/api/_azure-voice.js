// Official Azure Speech REST API. Credentials stay in Cloudflare secrets.
const escapeXml = text => text.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
export async function synthesizeAzure(text, key, region) {
  if(typeof key!=='string'||!key.trim()||!/^[a-z][a-z0-9]{1,31}$/.test(region))throw new Error('azure-config');
  const ssml='<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="ja-JP-NanamiNeural"><prosody rate="-12%">'+escapeXml(text)+'</prosody></voice></speak>';
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),20000);
  try{
    const r=await fetch('https://'+region+'.tts.speech.microsoft.com/cognitiveservices/v1',{
      method:'POST',headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'KotobaEhon'},body:ssml,signal:controller.signal,redirect:'error'
    });
    if(!r.ok){const error=new Error('azure-http-'+r.status);error.retryAfter=r.headers.get('Retry-After');if(r.body)await r.body.cancel().catch(()=>{});throw error}
    if(!/^audio\/mpeg(?:;|$)/i.test(r.headers.get('Content-Type')||''))throw new Error('azure-format');
    const reader=r.body?.getReader();if(!reader)throw new Error('empty-audio');
    let size=0;const parts=[];
    for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>512000){await reader.cancel();throw new Error('size')}parts.push(value)}
    if(size<500)throw new Error('empty-audio');
    const audio=new Uint8Array(size);let offset=0;for(const p of parts){audio.set(p,offset);offset+=p.byteLength}return audio;
  }catch(e){if(controller.signal.aborted)throw new Error('synthesis-timeout');throw e}
  finally{clearTimeout(timer)}
}
