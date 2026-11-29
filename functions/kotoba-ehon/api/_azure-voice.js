// Official Azure Speech REST API. Credentials stay in Cloudflare secrets.
const escapeXml = text => text.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));
export async function synthesizeAzure(text, key, region) {
  if(typeof key!=='string'||!key.trim()||!/^[a-z][a-z0-9]{1,31}$/.test(region))throw new Error('azure-config');
  const ssml='<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="ja-JP"><voice name="ja-JP-NanamiNeural"><prosody rate="-12%">'+escapeXml(text)+'</prosody></voice></speak>';
  const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),20000);
  try{
    const r=await fetch('https://'+region+'.tts.speech.microsoft.com/cognitiveservices/v1',{
      method:'POST',headers:{'Ocp-Apim-Subscription-Key':key,'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'KotobaEhon'},body:ssml,signal:controller.signal,redirect:'manual'
    });
    // Workers supports manual/follow only. Never forward the subscription key to a redirect target.
    if(r.status>=300&&r.status<400){if(r.body)await r.body.cancel().catch(()=>{});throw new Error('azure-http-'+r.status)}
    if(!r.ok){const error=new Error('azure-http-'+r.status);error.retryAfter=r.headers.get('Retry-After');if(r.body)await r.body.cancel().catch(()=>{});throw error}
    const mime=(r.headers.get('Content-Type')||'').split(';')[0].trim().toLowerCase();
    if(mime&&!['audio/mpeg','audio/mp3','application/octet-stream','audio/x-mpeg'].includes(mime))throw new Error('azure-format');
    const reader=r.body?.getReader();if(!reader)throw new Error('azure-empty-audio');
    let size=0;const parts=[];
    for(;;){let part;try{part=await reader.read()}catch(e){throw new Error('azure-read')}const {done,value}=part;if(done)break;size+=value.byteLength;if(size>512000){await reader.cancel();throw new Error('azure-size')}parts.push(value)}
    if(size<500)throw new Error('azure-empty-audio');
    const audio=new Uint8Array(size);let offset=0;for(const p of parts){audio.set(p,offset);offset+=p.byteLength}if(!(audio[0]===73&&audio[1]===68&&audio[2]===51)&&!(audio[0]===255&&(audio[1]&224)===224))throw new Error('azure-format');return audio;
  }catch(e){if(controller.signal.aborted)throw new Error('synthesis-timeout');if(/^azure-/.test(String(e?.message)))throw e;throw new Error('azure-network')}
  finally{clearTimeout(timer)}
}
